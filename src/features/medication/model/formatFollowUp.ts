import { diffDays } from '@/shared/clock/time';
import { FOLLOW_UP_TEXT, type FollowUp } from './followUp';

// 다음 약이 어제보다 오래되면 판정하지 않으므로 연락한 날은 그제까지다.
const DAY_TEXT = ['오늘', '어제', '그제'];

/**
 * 연락 뒤에 있었던 일만 말한다. '덕분에', '효과' 같은 인과는 쓰지 않는다.
 * 다음 약이 언제 것인지도 적는다. '다음 약'이라고만 하면 어제 약의 결과가 오늘 약으로 읽힌다.
 */
export const formatFollowUp = ({ result, contactAt, contactSlot, nextDay, nextSlot }: FollowUp, now: number) => {
  // 줄바꿈 없는 공백(\u00a0)으로 잇는다. 좁은 카드에서 '오늘'과 '08:00'이 다른 줄로 갈라지지 않게 한다.
  const doseText = (day: number, slot: string) => `${DAY_TEXT[diffDays(now, day)]}\u00a0${slot}\u00a0약`;
  return `${doseText(contactAt, contactSlot)}은 연락해서 확인했고, ${doseText(nextDay, nextSlot)}은 ${FOLLOW_UP_TEXT[result]}.`;
};
