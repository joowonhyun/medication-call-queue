import { diffDays } from '@/shared/clock/time';
import { FOLLOW_UP_TEXT, type FollowUp } from './followUp';

// 다음 약이 어제보다 오래되면 판정하지 않으므로 연락한 날은 그제까지다.
const DAY_TEXT = ['오늘', '어제', '그제'];

/** 연락 뒤에 있었던 일만 말한다. '덕분에', '효과' 같은 인과는 쓰지 않는다. */
export const formatFollowUp = ({ result, contactAt, contactSlot }: FollowUp, now: number) =>
  `지난 연락(${DAY_TEXT[diffDays(now, contactAt)]} ${contactSlot} 약) 뒤 다음 약은 ${FOLLOW_UP_TEXT[result]}`;
