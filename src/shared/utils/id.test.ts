import { describe, it, expect } from 'vitest';
import { isUiLog, nextLogId } from './id';

describe('nextLogId', () => {
  it('호출할 때마다 다른 값을 준다. 같은 슬롯을 연달아 기록해도 키가 겹치지 않는다', () => {
    const ids = [nextLogId(), nextLogId(), nextLogId()];
    expect(new Set(ids).size).toBe(3);
  });

  it('화면이 만든 기록은 생성기가 만든 데모 로그와 구분된다', () => {
    expect(isUiLog(nextLogId())).toBe(true);
    expect(isUiLog('log-1')).toBe(false); // mockLogs가 쓰는 형식
  });
});
