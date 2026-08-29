import type { DoseLog } from '@/features/medication/model/types';
import { startOfDay } from '@/shared/clock/time';

const DAY_MS = 86_400_000;

/** 판정 창은 '오늘 0시부터'다. 창의 정의를 두 판정 함수가 공유한다. */
export const todayLogs = (logs: DoseLog[], now: number) => {
  const ds = startOfDay(now);
  return logs.filter((l) => l.at >= ds && l.at < ds + DAY_MS);
};
