import type { CallQueue } from '@/features/medication/model/callQueue';
import { formatAllDone } from '@/features/medication/model/formatProgress';

/** 전화할 사람이 없을 때 카드 자리를 채운다. */
export const AllDone = ({ queue }: { queue: CallQueue }) => {
  const { title, guide } = formatAllDone(queue);

  return (
    <div className="py-10">
      <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance">{title}</h2>
      <p className="mt-3 text-base text-ink-sub">{guide}</p>
    </div>
  );
};
