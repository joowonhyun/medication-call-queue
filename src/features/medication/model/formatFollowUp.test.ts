import { describe, it, expect } from 'vitest';
import { formatFollowUp } from './formatFollowUp';

const now = new Date(2026, 7, 28, 9, 30).getTime();
const contactAt = (day: number) => new Date(2026, 7, day, 21, 0).getTime();

describe('formatFollowUp', () => {
  it.each([
    ['SELF_TAKEN', '지난 연락(어제 19:00 약) 뒤 다음 약은 스스로 먹음'],
    ['SELF_SKIPPED', '지난 연락(어제 19:00 약) 뒤 다음 약은 스스로 건너뜀'],
    ['NO_SELF_RECORD', '지난 연락(어제 19:00 약) 뒤 다음 약은 스스로 남긴 기록 없음'],
  ] as const)('%s', (result, text) => {
    expect(formatFollowUp({ result, contactAt: contactAt(27), contactSlot: '19:00' }, now)).toBe(text);
  });

  it('연락한 날을 오늘, 어제, 그제로 말한다', () => {
    const on = (day: number) => formatFollowUp({ result: 'SELF_TAKEN', contactAt: contactAt(day), contactSlot: '08:00' }, now);
    expect(on(28)).toContain('오늘 08:00');
    expect(on(27)).toContain('어제 08:00');
    expect(on(26)).toContain('그제 08:00'); // 그제 마지막 약에 연락했으면 다음 약은 어제다
  });
});
