import type { CallEntry } from '@/features/medication/model/callQueue';
import { formatCallCard } from '@/features/medication/model/formatCallCard';
import { CallButton } from './CallButton';
import { CallResultButtons } from './CallResultButtons';

interface CallCardProps {
  entry: CallEntry;
  now: number;
  onRecorded: (patientId: string) => void;
}

/** 한 사람에 대해 순서대로: 누구인지 → 왜 전화하는지 → 전화 → 결과. */
export const CallCard = ({ entry, now, onRecorded }: CallCardProps) => {
  const { about, title, facts, needsCall } = formatCallCard(entry, now);

  return (
    <article aria-label={entry.patient.name} className="rounded-card border-2 border-primary bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-[22px] font-bold">{entry.patient.name}</h2>
        <span className="text-sm font-medium text-ink-sub">{about}</span>
      </div>

      <p className="mt-3 text-lg font-bold">{title}</p>
      {facts.map((fact) => (
        <p key={fact} className="mt-1 text-[15px] font-medium text-ink-sub">
          {fact}
        </p>
      ))}

      {needsCall && <CallButton />}
      <CallResultButtons entry={entry} onRecorded={onRecorded} />
    </article>
  );
};
