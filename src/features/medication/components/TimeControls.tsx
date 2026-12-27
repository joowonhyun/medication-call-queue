import { useTimeTravel } from '@/features/medication/hooks/useTimeTravel';

const STEPS = [
  ['-1일', 'day', -1],
  ['-1시간', 'hour', -1],
  ['+1시간', 'hour', 1],
  ['+1일', 'day', 1],
] as const;

const BTN = 'h-10 rounded-btn bg-fill px-2.5 text-[13px] font-bold text-ink-sub active:bg-line';

/** 언제·어느 시간대에서 열어도 상태 전이를 그대로 재현할 수 있어야 한다 (D7). */
export const TimeControls = () => {
  const { move, reset } = useTimeTravel();

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <span className="shrink-0 text-[13px] font-bold text-ink-mute">데모: 가상 시간</span>
      <div className="ml-auto flex shrink-0 gap-1.5">
        {STEPS.map(([label, unit, amount]) => (
          <button key={label} className={BTN} onClick={() => move(unit, amount)}>
            {label}
          </button>
        ))}
        <button className={BTN} onClick={reset}>
          초기화
        </button>
      </div>
    </div>
  );
};
