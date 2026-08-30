import { useClockStore } from '@/features/medication/store/clockStore';
import { fmtTime } from '@/shared/clock/time';

export const Header = ({ onRefresh }: { onRefresh: () => void }) => {
  const now = useClockStore((s) => s.now);
  const d = new Date(now);

  return (
    <header className="sticky top-0 z-20 -mx-5 flex items-baseline gap-2 bg-bg/90 px-5 py-3 backdrop-blur-sm">
      <h1 className="text-[22px] font-bold tracking-tight">오늘 복약 현황</h1>
      <span className="ml-auto text-sm font-medium text-ink-mute">
        {d.getMonth() + 1}/{d.getDate()} {fmtTime(now)} 기준
      </span>
      <button className="text-sm font-semibold text-primary active:text-primary-pressed" onClick={onRefresh}>
        정렬 새로고침
      </button>
    </header>
  );
}
