import { useState } from 'react';
import { useClockStore, makeAnchor } from '@/shared/clock/clockStore';
import { setFailNext, getFailNext } from '@/features/medication/data/fakeApi';

const H = 3_600_000;
const DAY = 24 * H;

export const TimeMachinePanel = () => {
  const { advance, setNow } = useClockStore();
  const [failArmed, setFailArmed] = useState(getFailNext());
  const toggleFail = () => {
    setFailNext(!failArmed);
    setFailArmed(!failArmed);
  };

  return (
    <footer className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-md rounded-t-card bg-surface px-5 pt-3 pb-4 shadow-[0_-2px_8px_rgba(0,0,0,0.06)]">
      <div className="flex items-center gap-2">
        <span className="text-[13px] font-bold text-ink-mute">데모: 가상 시간</span>
        <div className="ml-auto flex gap-1.5">
          {([['-1일', -DAY], ['-1시간', -H], ['+1시간', H], ['+1일', DAY]] as const).map(([label, ms]) => (
            <button
              key={label}
              className="h-10 rounded-btn bg-fill px-2.5 text-[13px] font-bold text-ink-sub active:bg-line"
              onClick={() => advance(ms)}
            >
              {label}
            </button>
          ))}
          <button
            className="h-10 rounded-btn bg-fill px-2.5 text-[13px] font-bold text-ink-sub active:bg-line"
            onClick={() => setNow(makeAnchor())}
          >
            초기화
          </button>
        </div>
      </div>
      <label className="mt-2 flex items-center gap-2 text-[13px] font-medium text-ink-mute">
        <input type="checkbox" className="size-4 accent-primary" checked={failArmed} onChange={toggleFail} />
        다음 저장 요청을 실패시키기 (롤백 데모)
      </label>
    </footer>
  );
}
