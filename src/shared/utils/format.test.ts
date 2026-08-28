import { describe, it, expect } from 'vitest';
import { formatRate, formatRateValue } from './format';

describe('formatRate', () => {
  it('소수 첫째 자리까지 퍼센트로 적는다', () => {
    expect(formatRate(0.978)).toBe('97.8%');
    expect(formatRate(1)).toBe('100.0%');
    expect(formatRateValue(0.5)).toBe('50.0');
  });

  it('셀 수 없는 비율은 0%가 아니라 —', () => {
    expect(formatRate(null)).toBe('—');
    expect(formatRateValue(null)).toBe('—');
  });
});
