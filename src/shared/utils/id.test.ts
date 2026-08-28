import { describe, it, expect } from 'vitest';
import { nextLogId } from './id';

describe('nextLogId', () => {
  it('호출할 때마다 다른 값을 준다 — 같은 슬롯을 연달아 기록해도 키가 겹치지 않는다', () => {
    const ids = [nextLogId(), nextLogId(), nextLogId()];
    expect(new Set(ids).size).toBe(3);
  });
});
