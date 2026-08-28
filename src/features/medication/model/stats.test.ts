import { describe, it, expect } from 'vitest';
import { summarize } from './stats';
import { assessPatient } from './assessment';
import type { AdhdPatient, PainkillerPatient, DoseLog, Patient } from './types';
import { makeAnchor, startOfDay, slotToMs } from '@/shared/clock/clockStore';

const anchor = makeAnchor(new Date(2026, 7, 28)); // 09:30
const ds = startOfDay(anchor);

const adhd = (id: string, slots: string[]): AdhdPatient =>
  ({ id, name: `환자${id}`, age: 60, medName: '아토목세틴', type: 'ADHD', slots });
const prn = (id: string): PainkillerPatient =>
  ({ id, name: `환자${id}`, age: 50, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4 });
const taken = (patientId: string, at: number, slotTime?: string): DoseLog =>
  ({ id: `l-${patientId}-${at}`, patientId, status: 'TAKEN', at, source: 'PATIENT', slotTime });

const build = (patients: Patient[], logs: DoseLog[]) =>
  summarize(patients, new Map(patients.map((p) => [p.id, assessPatient(p, logs, anchor)])));

describe('summarize', () => {
  it('시간대별 막대는 슬롯 시각으로 묶이고 미래 도즈는 처리율에서 빠진다', () => {
    const patients = [adhd('a1', ['08:00', '19:00']), adhd('a2', ['08:00'])];
    const s = build(patients, [taken('a1', slotToMs(ds, '08:05'), '08:00')]);

    expect(s.bars.map((b) => b.time)).toEqual(['08:00', '19:00']);
    expect(s.bars[0].counts).toMatchObject({ TAKEN: 1, UNVERIFIED: 1 });
    expect(s.bars[1].counts.UPCOMING).toBe(1); // 저녁 도즈는 아직 문제가 아니다
    expect(s.passed).toBe(2); // 08:00 두 건만 지났다
    expect(s.handled).toBe(1);
    expect(s.rate).toBeCloseTo(0.5);
  });

  it('유형별 행은 레벨을 나눠 세고, PRN 처리율은 null이다 (정해진 도즈가 없다)', () => {
    const patients = [adhd('a1', ['08:00']), prn('p1')];
    const s = build(patients, [taken('p1', slotToMs(ds, '06:00')), taken('p1', slotToMs(ds, '08:00'))]);

    expect(s.levels).toMatchObject({ URGENT: 2 }); // ADHD 확인 필요 + PRN 간격 미달
    const adhdRow = s.rows.find((r) => r.type === 'ADHD')!;
    const prnRow = s.rows.find((r) => r.type === 'PAINKILLER')!;
    expect(adhdRow).toMatchObject({ patients: 1, urgent: 1, rate: 0 });
    expect(prnRow).toMatchObject({ patients: 1, urgent: 1, rate: null });
    expect(s.prnDoses).toBe(2);
    expect(s.prnViolations).toBe(1);
  });
});
