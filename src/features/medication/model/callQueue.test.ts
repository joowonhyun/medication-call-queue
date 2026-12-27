import { describe, it, expect } from 'vitest';
import { buildCallQueue, resolveCurrent } from './callQueue';
import type { AdhdPatient, DoseLog, PainkillerPatient, Patient } from './types';
import { makeAnchor } from '@/features/medication/stores/clockStore';
import { slotToMs, startOfDay } from '@/shared/clock/time';

const now = makeAnchor(new Date(2026, 7, 28)); // 09:30
const at = (hhmm: string) => slotToMs(startOfDay(now), hhmm);

const adhd = (id: string, slots = ['08:00']): AdhdPatient => ({ id, name: id, age: 60, medName: '아토목세틴', type: 'ADHD', slots });
const prn = (id: string): PainkillerPatient => ({
  id, name: id, age: 60, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4,
});
const ids = (entries: { patient: Patient }[]) => entries.map((e) => e.patient.id);

const tooSoon: DoseLog[] = ['06:00', '08:00'].map((t) => ({ id: `log-${t}`, patientId: 'prn', status: 'TAKEN', at: at(t), source: 'PATIENT' }));
const mine = (over: Partial<DoseLog>): DoseLog => ({ id: 'ui-log-1', patientId: 'a', status: 'TAKEN', at: now, source: 'CAREGIVER', ...over });
const patients = [adhd('a'), adhd('evening', ['19:00']), prn('prn'), adhd('b')];

describe('buildCallQueue', () => {
  it('전화할 사람만 급한 순서로 담고, 나머지는 따로 둔다', () => {
    const queue = buildCallQueue(patients, tooSoon, now);
    expect(ids(queue.waiting)).toEqual(['prn', 'a', 'b']);
    expect(ids(queue.rest)).toEqual(['evening']);
    expect(queue.handled).toEqual([]);
  });

  it('통화 결과를 남기면 전화할 사람에서 빠지고 끝난 수가 는다', () => {
    const queue = buildCallQueue(patients, [...tooSoon, mine({ slotTime: '08:00', contactOutcome: 'TAKEN_ON_CALL' })], now);
    expect(ids(queue.waiting)).toEqual(['prn', 'b']);
    expect(ids(queue.handled)).toEqual(['a']);
  });

  it.each([
    ['ADHD', { patientId: 'a', slotTime: '08:00' }],
    ['진통제', { patientId: 'prn' }],
  ])('전화를 안 받은 사람은 끝난 것이 아니라 다시 걸 사람이다 (%s)', (_, over) => {
    const queue = buildCallQueue(patients, [...tooSoon, mine({ status: 'UNREACHED', ...over })], now);
    expect(ids(queue.retry)).toEqual([over.patientId]);
    expect(ids(queue.waiting)).not.toContain(over.patientId);
    expect(queue.handled).toEqual([]);
  });

  it('안 받은 뒤에 진통제를 또 먹었으면 다시 전화할 사람이다', () => {
    const again: DoseLog = { id: 'log-late', patientId: 'prn', status: 'TAKEN', at: now, source: 'PATIENT' };
    const queue = buildCallQueue(patients, [...tooSoon, mine({ status: 'UNREACHED', patientId: 'prn' }), again], now);
    expect(ids(queue.waiting)).toContain('prn');
  });
});

describe('resolveCurrent', () => {
  const queue = buildCallQueue(patients, tooSoon, now);

  it('고른 사람이 없으면 가장 급한 사람이다', () => {
    expect(resolveCurrent(queue, null)?.patient.id).toBe('prn');
  });

  it('직접 고른 사람은 전화할 일이 없어도 보여 준다', () => {
    expect(resolveCurrent(queue, { id: 'evening', at: now, isPinned: true })?.patient.id).toBe('evening');
  });

  it('방금 기록한 사람에게 물을 것이 남았으면 그대로 두고, 없으면 다음 사람으로 넘어간다', () => {
    expect(resolveCurrent(queue, { id: 'b', at: now, isPinned: false })?.patient.id).toBe('b');
    expect(resolveCurrent(queue, { id: 'evening', at: now, isPinned: false })?.patient.id).toBe('prn');
  });

  it('시간을 옮기면 고른 것을 잊고 급한 순서로 돌아간다', () => {
    expect(resolveCurrent(queue, { id: 'evening', at: now - 1, isPinned: true })?.patient.id).toBe('prn');
  });

  it('전화할 사람이 없으면 아무도 고르지 않는다', () => {
    expect(resolveCurrent(buildCallQueue([adhd('evening', ['19:00'])], [], now), null)).toBeNull();
  });
});
