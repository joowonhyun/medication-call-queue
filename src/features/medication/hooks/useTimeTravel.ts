import { demoLogs, mergeLogs } from '@/features/medication/mocks/demoData';
import { useClockStore } from '@/features/medication/stores/clockStore';
import { useDoseStore } from '@/features/medication/stores/doseStore';
import { addDays, fmtTime } from '@/shared/clock/time';

const HOUR = 3_600_000;

const formatClock = (now: number) => {
  const d = new Date(now);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${fmtTime(now)}`;
};

/**
 * 가상 시계를 옮기면서 그 사이 환자 기록도 함께 만든다. 시계만 옮기면 새로 지난 슬롯에 기록이 하나도 없어
 * 전부 '확인 필요'로 올라오고(실측: 하루를 옮기면 조치 필요 6명 → 17명, 완료 0명),
 * 36명 중 소수를 골라 처리한다는 이 화면의 전제가 무너진다.
 */
export const useTimeTravel = () => {
  const now = useClockStore((s) => s.now);
  const base = useClockStore((s) => s.base);
  const setNow = useClockStore((s) => s.actions.setNow);
  const seed = useDoseStore((s) => s.actions.seed);

  // 시드를 먼저 넣는 순서를 지킨다. 시계가 먼저 바뀌면 옛 기록으로 판정한 화면이 나올 수 있다.
  const travelTo = (next: number) => {
    seed(mergeLogs(demoLogs(next, base), useDoseStore.getState().logs));
    setNow(next);
  };

  return {
    clock: formatClock(now),
    // 일 단위 이동은 밀리초가 아니라 날짜로 더한다. 서머타임 전환일에 24시간을 더하면
    // 09:30이 08:30이나 10:30이 되어, 매일 같은 시각을 보는 데모가 깨진다.
    move: (unit: 'day' | 'hour', amount: number) => travelTo(unit === 'day' ? addDays(now, amount) : now + amount * HOUR),
    reset: () => travelTo(base),
  };
};
