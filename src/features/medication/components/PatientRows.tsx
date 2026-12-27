import type { CallEntry } from '@/features/medication/model/callQueue';
import { formatCallCard } from '@/features/medication/model/formatCallCard';

interface PatientRowsProps {
  entries: CallEntry[];
  now: number;
  onOpen: (patientId: string) => void;
}

/** 이름과 이유 한 줄. 누르면 그 사람을 위쪽 카드로 연다. */
export const PatientRows = ({ entries, now, onOpen }: PatientRowsProps) => (
  <ul className="space-y-2">
    {entries.map((entry) => (
      <li key={entry.patient.id}>
        <button
          type="button"
          className="flex min-h-12 w-full items-center gap-3 rounded-btn bg-surface px-4 py-3 text-left text-[15px] active:bg-line"
          onClick={() => onOpen(entry.patient.id)}
        >
          <span className="shrink-0 font-bold">{entry.patient.name}</span>
          <span className="font-medium text-ink-sub">{formatCallCard(entry, now).title}</span>
        </button>
      </li>
    ))}
  </ul>
);
