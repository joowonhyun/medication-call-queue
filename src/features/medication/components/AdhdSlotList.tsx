import type { AdhdDetail } from '@/features/medication/model/assessment/types';
import type { DoseEntry } from '@/features/medication/hooks/useDoseRecorder';
import { SlotRow } from './SlotRow';

/** ADHD 환자의 오늘 도즈 목록. 줄 하나하나의 상태는 SlotRow가 들고 있다. */
export const AdhdSlotList = ({ detail, record }: { detail: AdhdDetail; record: (entry: DoseEntry) => void }) => (
  <ul className="mt-4 space-y-2">
    {detail.slots.map((slot) => (
      <SlotRow key={slot.time} slot={slot} record={record} />
    ))}
  </ul>
);
