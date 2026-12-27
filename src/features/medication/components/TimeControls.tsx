import { demoLogs, mergeLogs } from '@/features/medication/data/demoData';
import { useClockStore } from '@/features/medication/store/clockStore';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { addDays } from '@/shared/clock/time';

const HOUR = 3_600_000;

// 일 단위 이동은 밀리초가 아니라 날짜로 더한다. 서머타임 전환일에 24시간을 더하면
// 09:30이 08:30이나 10:30이 되어, 매일 같은 시각을 보는 데모가 깨진다.
const STEPS = [
  ['-1일', 'day', -1],
  ['-1시간', 'hour', -1],
  ['+1시간', 'hour', 1],
  ['+1일', 'day', 1],
] as const;

const BTN = 'h-10 rounded-btn bg-fill px-2.5 text-[13px] font-bold text-ink-sub active:bg-line';

/** 언제·어느 시간대에서 열어도 상태 전이를 그대로 재현할 수 있어야 한다 (D7). */
export const TimeControls = () => {
  const now = useClockStore((s) => s.now);
  const base = useClockStore((s) => s.base);
  const setNow = useClockStore((s) => s.actions.setNow);
  const seed = useDoseStore((s) => s.actions.seed);

  // 시계를 옮기면 그 사이 환자 기록도 함께 만든다. 시계만 옮기면 새로 지난 슬롯에 기록이 하나도 없어
  // 전부 '확인 필요'로 올라오고(실측: 하루를 옮기면 조치 필요 6명 → 17명, 완료 0명),
  // 36명 중 소수를 골라 처리한다는 이 화면의 전제가 무너진다.
  // 시드를 먼저 넣는 순서를 지킨다. 시계가 먼저 바뀌면 그 렌더에서 정렬 스냅샷이 옛 기록으로 뜬다.
  const travel = (next: number) => {
    seed(mergeLogs(demoLogs(next, base), useDoseStore.getState().logs));
    setNow(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <span className="shrink-0 text-[13px] font-bold text-ink-mute">데모: 가상 시간</span>
      <div className="ml-auto flex shrink-0 gap-1.5">
        {STEPS.map(([label, unit, amount]) => (
          <button
            key={label}
            className={BTN}
            onClick={() => travel(unit === 'day' ? addDays(now, amount) : now + amount * HOUR)}
          >
            {label}
          </button>
        ))}
        <button className={BTN} onClick={() => travel(base)}>
          초기화
        </button>
      </div>
    </div>
  );
};
