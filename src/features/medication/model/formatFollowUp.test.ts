import { describe, it, expect } from 'vitest';
import { formatFollowUp } from './formatFollowUp';
import type { FollowUp } from './followUp';

const day = (date: number, hour = 0) => new Date(2026, 7, date, hour).getTime();
const plain = (text: string) => text.replaceAll('\u00a0', ' ');
const now = day(28, 9);
const overnight: FollowUp = { result: 'SELF_TAKEN', contactAt: day(27, 21), contactSlot: '19:00', nextDay: day(28), nextSlot: '08:00' };

describe('formatFollowUp: 어느 약에 연락했고 그 다음이 언제 약인지 함께 말한다', () => {
  it.each([
    ['SELF_TAKEN', '어제 19:00 약은 연락해서 확인했고, 오늘 08:00 약은 스스로 먹었습니다.'],
    ['SELF_SKIPPED', '어제 19:00 약은 연락해서 확인했고, 오늘 08:00 약은 스스로 건너뛰었습니다.'],
    ['NO_SELF_RECORD', '어제 19:00 약은 연락해서 확인했고, 오늘 08:00 약은 스스로 남긴 기록이 없습니다.'],
  ] as const)('%s', (result, text) => {
    expect(plain(formatFollowUp({ ...overnight, result }, now))).toBe(text);
  });

  it('날짜와 시각은 줄이 바뀌어도 갈라지지 않는다', () => {
    const text = formatFollowUp(overnight, now);
    expect(text).toContain('어제\u00a019:00\u00a0약');
    expect(text).toContain('오늘\u00a008:00\u00a0약은');
  });

  it('다음 약이 오늘 것이 아니면 오늘 약으로 읽히지 않는다', () => {
    const yesterday = { ...overnight, contactAt: day(27, 9), contactSlot: '08:00', nextDay: day(27), nextSlot: '12:00' };
    expect(plain(formatFollowUp(yesterday, now))).toBe('어제 08:00 약은 연락해서 확인했고, 어제 12:00 약은 스스로 먹었습니다.');
  });

  it('그제 마지막 약에 연락했으면 다음 약은 어제다', () => {
    const older = { ...overnight, contactAt: day(26, 21), nextDay: day(27) };
    expect(plain(formatFollowUp(older, now))).toBe('그제 19:00 약은 연락해서 확인했고, 어제 08:00 약은 스스로 먹었습니다.');
  });
});
