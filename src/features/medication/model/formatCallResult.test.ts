import { describe, it, expect } from 'vitest';
import { buildCallQueue } from './callQueue';
import { formatCallResult } from './formatCallResult';
import type { AdhdPatient, DoseLog, PainkillerPatient, Patient } from './types';
import { makeAnchor } from '@/features/medication/stores/clockStore';
import { slotToMs, startOfDay } from '@/shared/clock/time';

const now = makeAnchor(new Date(2026, 7, 28)); // 09:30
const at = (hhmm: string) => slotToMs(startOfDay(now), hhmm);
const adhd: AdhdPatient = { id: 'p', name: 'p', age: 60, medName: '아토목세틴', type: 'ADHD', slots: ['06:00', '08:00'] };
const prn: PainkillerPatient = {
  id: 'p', name: 'p', age: 60, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4,
};
const log = (over: Partial<DoseLog>): DoseLog => ({ id: 'ui-log-1', patientId: 'p', status: 'TAKEN', at: now, source: 'CAREGIVER', ...over });
const selfTaken = log({ id: 'log-1', at: at('06:00'), slotTime: '06:00', source: 'PATIENT' });

const resultOf = (patient: Patient, logs: DoseLog[]) => {
  const [entry] = buildCallQueue([patient], logs, now).handled;
  return formatCallResult(entry, now);
};

describe('formatCallResult', () => {
  it.each([
    ['전화받고 먹음', { contactOutcome: 'TAKEN_ON_CALL' }],
    ['이미 먹었다고 함', { contactOutcome: 'ALREADY_TAKEN' }],
    ['안 먹음(외출 중)', { status: 'SKIPPED', skipReason: '외출 중' }],
  ] as const)('통화로 확인한 약만 말하고 환자가 스스로 남긴 약은 뺀다: %s', (text, over) => {
    expect(resultOf(adhd, [selfTaken, log({ slotTime: '08:00', ...over })])).toBe(`08:00 ${text}`);
  });

  it('진통제는 통화로 확인했다고 말한다', () => {
    const doses = ['06:00', '08:00'].map((t) => log({ id: `log-${t}`, at: at(t), source: 'PATIENT' }));
    expect(resultOf(prn, [...doses, log({ status: 'ACK' })])).toBe('통화로 확인');
  });
});
