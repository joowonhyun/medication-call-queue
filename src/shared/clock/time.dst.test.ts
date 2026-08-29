// 이 파일은 다른 시간대를 흉내 낸다. import 전에 TZ를 바꿔야 Date가 그 시간대로 동작한다.
process.env.TZ = 'America/New_York';

import { describe, it, expect } from 'vitest';
import { addDays, fmtTime, slotToMs, startOfDay, startOfNextDay } from './time';

// 2026-03-08은 미국 동부의 서머타임 시작일이다 (하루가 23시간).
// 평가자가 이런 날 이런 기기 설정으로 열어도 화면이 성립해야 한다는 것이 과제 제약이다.
const dstDay = new Date(2026, 2, 8, 9, 30).getTime();

describe('서머타임 전환일에도 시간 계산이 어긋나지 않는다', () => {
  it('시간대 흉내가 실제로 적용됐다 (이 검증이 없으면 테스트가 거짓 초록이 된다)', () => {
    expect(new Date(dstDay).getTimezoneOffset()).toBe(240); // EDT
    expect(startOfNextDay(dstDay) - startOfDay(dstDay)).toBe(23 * 3_600_000); // 23시간짜리 하루
  });

  it('슬롯은 라벨과 같은 시각을 가리킨다', () => {
    const ds = startOfDay(dstDay);
    for (const slot of ['08:00', '12:00', '19:00']) {
      expect(fmtTime(slotToMs(ds, slot))).toBe(slot);
    }
  });

  it('판정 창은 그 날의 실제 길이를 따른다', () => {
    const ds = startOfDay(dstDay);
    const lastMinute = startOfNextDay(dstDay) - 60_000;
    expect(lastMinute).toBeGreaterThan(ds);
    expect(startOfDay(lastMinute)).toBe(ds); // 같은 '오늘'
    expect(startOfDay(startOfNextDay(dstDay))).not.toBe(ds); // 여기부터는 내일
  });

  it('하루 이동은 같은 로컬 시각을 유지한다', () => {
    const dayBefore = new Date(2026, 2, 7, 9, 30).getTime(); // 전환 하루 전
    expect(fmtTime(addDays(dayBefore, 1))).toBe('09:30');
    expect(fmtTime(dayBefore + 24 * 3_600_000)).toBe('10:30'); // 밀리초로 더하면 이렇게 밀린다
  });
});
