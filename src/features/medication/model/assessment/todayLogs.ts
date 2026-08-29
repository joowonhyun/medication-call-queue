import type { DoseLog } from '@/features/medication/model/types';
import { startOfDay, startOfNextDay } from '@/shared/clock/time';

/**
 * 판정 창은 '오늘 0시부터 내일 0시까지'다. 창의 정의를 두 판정 함수가 공유한다.
 * 하루를 24시간으로 고정하지 않는 이유는 서머타임 전환일이 23시간·25시간이기 때문이다.
 */
export const todayLogs = (logs: DoseLog[], now: number) => {
  const from = startOfDay(now);
  const to = startOfNextDay(now);
  return logs.filter((l) => l.at >= from && l.at < to);
};
