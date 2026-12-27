import { describe, it, expect } from 'vitest';
import { fmtDuration, fmtTime, slotToMs, startOfDay } from './time';

// 시간 계산은 고정값으로 검증한다. 타임존만 바꾸는 테스트는 거짓 초록.
const noon = new Date(2026, 7, 28, 12, 34).getTime();

describe('시간 유틸', () => {
  it('startOfDay는 로컬 자정을 돌려준다', () => {
    const d = new Date(startOfDay(noon));
    expect([d.getHours(), d.getMinutes()]).toEqual([0, 0]);
    expect(d.getDate()).toBe(28);
  });

  it.each([[40, '40분'], [90, '1시간\u00a030분'], [120, '2시간'], [0, '0분']])('fmtDuration은 %i분을 %s으로 적는다', (minutes, text) => {
    expect(fmtDuration(minutes * 60_000)).toBe(text);
  });

  it('slotToMs와 fmtTime은 왕복한다', () => {
    expect(fmtTime(slotToMs(startOfDay(noon), '08:00'))).toBe('08:00');
    expect(fmtTime(slotToMs(startOfDay(noon), '19:05'))).toBe('19:05');
  });
});
