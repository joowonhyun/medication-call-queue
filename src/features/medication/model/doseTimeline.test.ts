import { describe, it, expect } from 'vitest';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { makeAnchor } from '@/features/medication/stores/clockStore';
import { slotToMs, startOfDay } from '@/shared/clock/time';
import { buildDoseTimeline } from './doseTimeline';
import type { AdhdPatient, DoseLog, PainkillerPatient, Patient } from './types';

const now = makeAnchor(new Date(2026, 7, 28)); // 09:30
const at = (hhmm: string) => slotToMs(startOfDay(now), hhmm);
const adhd = (slots: string[]): AdhdPatient => ({ id: 'p', name: '김가온', age: 62, medName: '아토목세틴', type: 'ADHD', slots });
const prn: PainkillerPatient = {
  id: 'p', name: '이나래', age: 55, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4,
};
const taken = (ms: number, i = 0): DoseLog => ({ id: `log-${ms}-${i}`, patientId: 'p', status: 'TAKEN', at: ms, source: 'PATIENT' });
const timelineOf = (p: Patient, logs: DoseLog[] = [], time = now) => buildDoseTimeline(assessPatient(p, logs, time).detail, time);
const looks = (p: Patient, logs: DoseLog[] = []) => timelineOf(p, logs)?.points.map((x) => [x.time, x.look]);

describe('buildDoseTimeline', () => {
  it('간격을 어기고 먹은 것만 따로 표시하고, 다음에 먹을 수 있는 시각을 잇는다', () => {
    const logs = ['06:00', '07:30', '09:00'].map((t) => taken(at(t)));
    expect(looks(prn, logs)).toEqual([['06:00', 'taken'], ['07:30', 'tooSoon'], ['09:00', 'tooSoon'], ['15:00', 'open']]);
  });

  it('하루 횟수를 다 썼으면 다음 점을 그리지 않는다', () => {
    const logs = ['06:00', '08:00'].map((t) => taken(at(t)));
    expect(looks({ ...prn, maxDailyDoses: 2 }, logs)).toEqual([['06:00', 'taken'], ['08:00', 'tooSoon']]);
  });

  it('겹치지 않으면 실제 시간 비율대로 놓는다', () => {
    const { points, nowPercent } = timelineOf(prn, ['06:00', '07:30', '09:00'].map((t) => taken(at(t))))!;
    expect(points.map((p) => Math.round(p.percent))).toEqual([0, 17, 33, 100]);
    expect(Math.round(nowPercent)).toBe(39); // 06:00~15:00 중 09:30
  });

  it('ADHD 약은 기록 없음과 아직을 구분한다', () => {
    expect(looks(adhd(['08:00', '12:00', '19:00']))).toEqual([['08:00', 'missed'], ['12:00', 'open'], ['19:00', 'open']]);
  });

  it('짧은 사이에 여러 번 먹어도 시각이 겹치지 않고 화면을 벗어나지 않는다', () => {
    const logs = Array.from({ length: 12 }, (_, i) => taken(now, i)); // 멈춘 시계에서 연달아 기록
    const { points } = timelineOf(prn, logs)!;
    const gaps = points.slice(1).map((p, i) => p.percent - points[i].percent);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(15);
    expect(points[0].percent).toBeGreaterThanOrEqual(0);
    expect(points.at(-1)!.percent).toBeLessThanOrEqual(100);
  });

  it('지금이 마지막 약보다 뒤면 오른쪽 끝, 첫 약보다 앞이면 왼쪽 끝이다', () => {
    const late = timelineOf(adhd(['08:00']))!;
    expect(late.nowPercent).toBe(100);
    expect(late.points[0].percent).toBeLessThan(100);
    expect(timelineOf(adhd(['19:00']))!.nowPercent).toBe(0);
  });

  it('먹은 기록이 없는 진통제는 그릴 것이 없다', () => {
    expect(timelineOf(prn)).toBeNull();
  });
});
