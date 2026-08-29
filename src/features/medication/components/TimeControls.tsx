import { makeAnchor, useClockStore } from '@/shared/clock/clockStore';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const STEPS = [
  ['-1일', -DAY],
  ['-1시간', -HOUR],
  ['+1시간', HOUR],
  ['+1일', DAY],
] as const;

const BTN = 'h-10 rounded-btn bg-fill px-2.5 text-[13px] font-bold text-ink-sub active:bg-line';

/** 과제 제약 — 평가자가 다른 시점·시간대에서 열어도 상태 전이를 재현할 수 있어야 한다 (D7). */
export const TimeControls = () => {
  const { advance, setNow } = useClockStore((s) => s.actions);

  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] font-bold text-ink-mute">데모: 가상 시간</span>
      <div className="ml-auto flex gap-1.5">
        {STEPS.map(([label, ms]) => (
          <button key={label} className={BTN} onClick={() => advance(ms)}>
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
