import { makeAnchor, useClockStore } from '@/features/medication/store/clockStore';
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

/** 과제 제약: 평가자가 다른 시점·시간대에서 열어도 상태 전이를 재현할 수 있어야 한다 (D7). */
export const TimeControls = () => {
  const now = useClockStore((s) => s.now);
  const { advance, setNow } = useClockStore((s) => s.actions);

  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] font-bold text-ink-mute">데모: 가상 시간</span>
      <div className="ml-auto flex gap-1.5">
        {STEPS.map(([label, unit, amount]) => (
          <button
            key={label}
            className={BTN}
            onClick={() => (unit === 'day' ? setNow(addDays(now, amount)) : advance(amount * HOUR))}
          >
            {label}
          </button>
        ))}
        <button className={BTN} onClick={() => setNow(makeAnchor())}>
          초기화
        </button>
      </div>
    </div>
  );
};
