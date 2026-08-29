import { describe, it, expect } from 'vitest';
import { makeAnchor, useClockStore } from './clockStore';

const base = new Date(2026, 7, 28, 14, 0); // 로컬 2026-08-28 14:00

describe('clockStore', () => {
  it('makeAnchor는 해당 날짜의 로컬 09:30을 반환한다', () => {
    expect(new Date(makeAnchor(base)).getHours()).toBe(9);
    expect(new Date(makeAnchor(base)).getMinutes()).toBe(30);
  });

  it('advance/setNow가 now를 갱신한다', () => {
    const anchor = makeAnchor(base);
    useClockStore.setState({ now: anchor });
    useClockStore.getState().actions.advance(3_600_000);
    expect(useClockStore.getState().now).toBe(anchor + 3_600_000);
    useClockStore.getState().actions.setNow(anchor);
    expect(useClockStore.getState().now).toBe(anchor);
  });
});
