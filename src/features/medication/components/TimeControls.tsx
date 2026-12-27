import { useTimeTravel } from '@/features/medication/hooks/useTimeTravel';

const STEPS = [
  ['-1일', 'day', -1],
  ['-1시간', 'hour', -1],
  ['+1시간', 'hour', 1],
  ['+1일', 'day', 1],
] as const;

const BTN = 'h-10 rounded-lg bg-surface px-2.5 text-sm font-semibold active:bg-line';

/** 언제·어느 시간대에서 열어도 상태 전이를 그대로 재현할 수 있어야 한다 (D7). */
export const TimeControls = () => {
  const { clock, move, reset } = useTimeTravel();

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ink-sub">지금 화면의 시각: {clock}</p>
      <div className="flex flex-wrap gap-1.5">
        {STEPS.map(([label, unit, amount]) => (
          <button key={label} type="button" className={BTN} onClick={() => move(unit, amount)}>
            {label}
          </button>
        ))}
        <button type="button" className={BTN} onClick={reset}>
          초기화
        </button>
      </div>
    </div>
  );
};
