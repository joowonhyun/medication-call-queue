import type { CallQueue } from '@/features/medication/model/callQueue';
import { formatProgress } from '@/features/medication/model/formatProgress';

/** 화면을 열자마자 "오늘 몇 명에게 전화하면 되는지"를 말한다. */
export const CallProgress = ({ queue }: { queue: CallQueue }) => {
  const { title, count, guide, summary, clock, segments } = formatProgress(queue);

  return (
    <header>
      <p className="text-sm font-medium text-ink-sub">{clock}</p>
      <h1 className="mt-1 text-[27px] leading-tight font-bold tracking-tight">
        {title} {count && <span className="text-danger">{count}</span>}
      </h1>
      <p className="mt-2 text-[15px] font-medium text-ink-sub">{guide}</p>

      <div className="mt-4 flex gap-1" aria-hidden>
        {segments.map(({ id, tone }) => (
          <span key={id} className={`h-1.5 flex-1 rounded-full ${tone}`} />
        ))}
      </div>
      <p className="mt-2 text-sm font-medium text-ink-sub">{summary}</p>
    </header>
  );
};
