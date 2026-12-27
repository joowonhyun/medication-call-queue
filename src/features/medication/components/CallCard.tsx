import type { CallEntry } from '@/features/medication/model/callQueue';
import { formatCallCard } from '@/features/medication/model/formatCallCard';
import { CallButton } from './CallButton';
import { CallResultButtons } from './CallResultButtons';
import { DoseTimeline } from './DoseTimeline';

interface CallCardProps {
  entry: CallEntry;
  now: number;
  onRecorded: (patientId: string) => void;
}

/** 한 사람에 대해 순서대로: 누구인지 → 왜 전화하는지 → 전화 → 결과. */
export const CallCard = ({ entry, now, onRecorded }: CallCardProps) => {
  const { about, title, facts, needsCall, isDanger } = formatCallCard(entry, now);

  return (
    <article aria-label={entry.patient.name}>
      <p className="text-base text-ink-sub">{about}</p>
      <h2 className="text-4xl leading-tight font-bold tracking-tight">{entry.patient.name}</h2>
      <p className={`mt-2 text-xl leading-snug font-semibold text-balance ${isDanger ? 'text-danger' : ''}`}>{title}</p>

      <DoseTimeline detail={entry.assessment.detail} now={now} />

      <div className="mt-3 text-base text-ink-sub">
        {facts.map((fact) => (
          <p key={fact}>{fact}</p>
        ))}
      </div>

      <div className="mt-5">
        {needsCall && <CallButton />}
        <CallResultButtons entry={entry} onRecorded={onRecorded} />
      </div>
    </article>
  );
};
