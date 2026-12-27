import type { CallEntry } from '@/features/medication/model/callQueue';
import { formatCallCard } from '@/features/medication/model/formatCallCard';

interface PatientRowsProps {
  entries: CallEntry[];
  current: CallEntry | null;
  now: number;
  onOpen: (patientId: string) => void;
}

const toRow = (entry: CallEntry, current: CallEntry | null, now: number) => ({
  id: entry.patient.id,
  name: entry.patient.name,
  isCurrent: entry === current,
  ...formatCallCard(entry, now),
});

/** 이름과 이유 한 줄. 누르면 그 사람을 카드로 연다. */
export const PatientRows = ({ entries, current, now, onOpen }: PatientRowsProps) => (
  <ul>
    {entries.map((entry) => toRow(entry, current, now)).map(({ id, name, short, isDanger, isCurrent }) => (
      <li key={id}>
        <button
          type="button"
          aria-current={isCurrent}
          className="-mx-3 flex min-h-[54px] w-[calc(100%+24px)] items-center justify-between gap-3 rounded-xl px-3 text-left hover:bg-line/50 active:bg-line aria-[current=true]:bg-surface"
          onClick={() => onOpen(id)}
        >
          <span className="shrink-0 text-lg font-bold">{name}</span>
          <span className={`text-right text-base ${isDanger ? 'font-semibold text-danger' : 'font-medium text-ink-sub'}`}>{short}</span>
        </button>
      </li>
    ))}
  </ul>
);
