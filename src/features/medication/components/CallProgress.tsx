import type { CallQueue } from '@/features/medication/model/callQueue';
import { formatProgress } from '@/features/medication/model/formatProgress';

/** 화면을 열자마자 "몇 명에게 전화하면 되는지"를 말한다. */
export const CallProgress = ({ queue }: { queue: CallQueue }) => {
  const { title, status } = formatProgress(queue);

  return (
    <header className="flex items-baseline justify-between gap-3 px-6 pt-6 md:bg-fill">
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="text-right text-base font-medium text-ink-sub">{status}</p>
    </header>
  );
};
