import { describe, it, expect } from 'vitest';
import { useClockStore, makeAnchor, startOfDay, slotToMs, fmtTime } from './clockStore';

// 시계는 고정값으로 검증한다 — 타임존만 바꾸는 테스트는 거짓 초록.
const base = new Date(2026, 7, 28, 14, 0); // 로컬 2026-08-28 14:00

describe('clockStore', () => {
  it('makeAnchor는 해당 날짜의 로컬 09:30을 반환한다', () => {
    expect(new Date(makeAnchor(base)).getHours()).toBe(9);
    expect(new Date(makeAnchor(base)).getMinutes()).toBe(30);
  });

  it('advance/setNow가 now를 갱신한다', () => {
    const anchor = makeAnchor(base);
    useClockStore.setState({ now: anchor });
    useClockStore.getState().advance(3_600_000);
    expect(useClockStore.getState().now).toBe(anchor + 3_600_000);
    useClockStore.getState().setNow(anchor);
    expect(useClockStore.getState().now).toBe(anchor);
  });

  it('slotToMs와 startOfDay가 로컬 자정 기준으로 계산된다', () => {
    const anchor = makeAnchor(base);
    const ds = startOfDay(anchor);
    expect(new Date(ds).getHours()).toBe(0);
    expect(fmtTime(slotToMs(ds, '08:00'))).toBe('08:00');
  });
});
