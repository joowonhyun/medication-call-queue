import { describe, it, expect } from 'vitest';
import { demoLogs, demoPatients, mergeLogs } from './demoData';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { resolveFollowUp } from '@/features/medication/model/followUp';
import { addDays } from '@/shared/clock/time';
import type { DoseLog, PainkillerPatient } from '@/features/medication/model/types';

const HOUR = 3_600_000;
const anchor = new Date(2026, 7, 28, 9, 30).getTime();

const urgentCount = (now: number) => {
  const logs = demoLogs(now, anchor);
  return demoPatients.filter((p) => assessPatient(p, logs, now).level === 'URGENT').length;
};

describe('데모 데이터셋', () => {
  it('첫 화면의 조치 필요는 36명 중 6명이고, 며칠 옮겨도 소수로 남는다', () => {
    expect(urgentCount(anchor)).toBe(6);
    for (const days of [-2, -1, 1, 2, 3]) {
      const count = urgentCount(addDays(anchor, days));
      expect(count).toBeGreaterThanOrEqual(3);
      expect(count).toBeLessThanOrEqual(9);
    }
  });

  it('첫 화면에 연락한 다음 약의 세 결과가 모두 있다', () => {
    const logs = demoLogs(anchor, anchor);
    const results = new Set(demoPatients.map((p) => resolveFollowUp(p, logs, anchor)?.result));
    expect(results).toEqual(new Set([undefined, 'SELF_TAKEN', 'SELF_SKIPPED', 'NO_SELF_RECORD']));
  });
});

describe('mergeLogs', () => {
  const demo: DoseLog = { id: 'log-1', patientId: 'pt-1', status: 'TAKEN', at: anchor, source: 'PATIENT', slotTime: '08:00' };
  const mine: DoseLog = { ...demo, id: 'ui-log-1', source: 'CAREGIVER' };

  it('담당자가 닫은 슬롯에는 데모 기록을 넣지 않는다', () => {
    expect(mergeLogs([demo], [mine])).toEqual([mine]);
  });

  it('화면에 있던 옛 데모 기록은 버리고 담당자가 남긴 기록만 이어 간다', () => {
    const stale = { ...demo, id: 'log-old', patientId: 'pt-9' };
    expect(mergeLogs([], [stale, mine])).toEqual([mine]);
  });

  it('다른 날, 다른 환자의 같은 슬롯은 남긴다', () => {
    const yesterday = { ...demo, id: 'log-2', at: addDays(anchor, -1) };
    const other = { ...demo, id: 'log-3', patientId: 'pt-2' };
    expect(mergeLogs([yesterday, other], [mine])).toEqual([yesterday, other, mine]);
  });

  it('연락 안 됨은 슬롯을 닫지 않으므로 뒤에 온 기록을 가리지 않는다 (D9)', () => {
    const attempt: DoseLog = { ...mine, status: 'UNREACHED' };
    expect(mergeLogs([demo], [attempt])).toHaveLength(2);
  });

  it('확인함 뒤에 생긴 간격 위반은 다시 조치 필요로 올라온다. 순서가 틀리면 확인된 것으로 읽힌다 (D10)', () => {
    const patient: PainkillerPatient = {
      id: 'prn', name: '김가온', age: 60, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4,
    };
    const dose = (id: string, at: number): DoseLog => ({ id, patientId: 'prn', status: 'TAKEN', at, source: 'PATIENT' });
    const ack: DoseLog = { id: 'ui-log-2', patientId: 'prn', status: 'ACK', at: anchor, source: 'CAREGIVER' };
    const seen = [dose('log-a', anchor - 3 * HOUR), dose('log-b', anchor - HOUR)];

    expect(assessPatient(patient, mergeLogs(seen, [ack]), anchor).level).toBe('WATCH');
    const later = mergeLogs([...seen, dose('log-c', anchor + HOUR)], [ack]);
    expect(assessPatient(patient, later, anchor + 2 * HOUR).level).toBe('URGENT');
  });
});
