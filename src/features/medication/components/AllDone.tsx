import type { CallQueue } from '@/features/medication/model/callQueue';
import { formatCallResult } from '@/features/medication/model/formatCallResult';
import { formatAllDone } from '@/features/medication/model/formatProgress';

/** 전화할 사람이 없을 때 카드 자리를 채운다. 오늘 통화로 알아낸 것을 한 사람에 한 줄씩 보여 준다. */
export const AllDone = ({ queue }: { queue: CallQueue }) => {
  const { title, guide } = formatAllDone(queue);

  return (
    <div className="py-10">
      <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance">{title}</h2>
      <p className="mt-3 text-base text-ink-sub">{guide}</p>

      {queue.handled.length > 0 && (
        <ul aria-label="오늘 통화 결과" className="mt-6 border-t border-line">
          {queue.handled.map((entry) => (
            <li key={entry.patient.id} className="flex items-baseline justify-between gap-3 border-b border-line py-3">
              <span className="shrink-0 text-lg font-bold">{entry.patient.name}</span>
              <span className="text-right text-base text-ink-sub">{formatCallResult(entry, queue.now)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
