// 과제 제약: 평가자가 며칠 뒤 다른 시간대(기기 설정)에서 열어도 화면이 의미 있어야 한다.
// import 전에 TZ를 바꿔야 Date가 그 시간대로 동작한다.
process.env.TZ = 'America/New_York';

import { describe, it, expect } from 'vitest';
import { generatePatients } from './mockPatients';
import { generateLogs } from './mockLogs';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { makeAnchor } from '@/features/medication/store/clockStore';
import { fmtTime, slotToMs, startOfDay, startOfNextDay } from '@/shared/clock/time';

// 서머타임 시작일(23시간), 종료일(25시간), 평범한 날, 연말
const DAYS = [
  ['서머타임 시작', new Date(2026, 2, 8)],
  ['서머타임 종료', new Date(2026, 10, 1)],
  ['평범한 날', new Date(2026, 6, 15)],
  ['연말', new Date(2026, 11, 31)],
] as const;

describe('다른 시간대·다른 날짜에서 열어도 화면이 성립한다', () => {
  it.each(DAYS)('%s', (_label, day) => {
    const anchor = makeAnchor(day);
    const patients = generatePatients();
    const logs = generateLogs(patients, anchor);
    const assessments = patients.map((p) => assessPatient(p, logs, anchor));

    // 1) 시계는 언제나 그날 아침 09:30을 가리킨다
    expect(fmtTime(anchor)).toBe('09:30');

    // 2) 슬롯 라벨과 실제 시각이 일치한다 (전환일에 한 시간 밀리면 여기서 잡힌다)
    const ds = startOfDay(anchor);
    for (const p of patients) {
      if (p.type !== 'ADHD') continue;
      for (const slot of p.slots) expect(fmtTime(slotToMs(ds, slot))).toBe(slot);
    }

    // 3) 생성된 기록은 전부 '오늘' 안, 그리고 지금 이전이다
    for (const l of logs) {
      expect(l.at).toBeGreaterThanOrEqual(ds);
      expect(l.at).toBeLessThan(startOfNextDay(anchor));
      expect(l.at).toBeLessThanOrEqual(anchor);
    }

    // 4) 화면이 '의미 있으려면' 오늘 처리할 대상이 실제로 있어야 한다
    const urgent = assessments.filter((a) => a.level === 'URGENT');
    expect(urgent.length).toBeGreaterThan(0);
    expect(urgent.every((a) => a.reasons.length > 0)).toBe(true); // 왜 올라왔는지도 붙어 있다
  });
});
