import { useCallback } from 'react';
import type { DoseLog, Patient } from '@/features/medication/model/types';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore } from '@/features/medication/store/clockStore';
import { nextLogId } from '@/shared/utils/id';

export type DoseEntry = Omit<DoseLog, 'id' | 'patientId' | 'source' | 'at'>;

/**
 * 카드에서 누른 기록은 전부 담당자의 대리 기록이고(D4), 시각은 가상 시계에서만 나온다.
 * 컴포넌트가 스토어 두 개를 직접 알지 않도록 이 훅 하나로 묶는다.
 */
export const useDoseRecorder = (patient: Patient) => {
  const now = useClockStore((s) => s.now);
  const addDose = useDoseStore((s) => s.actions.addDose);

  const record = useCallback(
    (entry: DoseEntry) => {
      void addDose({ ...entry, at: now, id: nextLogId(), patientId: patient.id, source: 'CAREGIVER' });
    },
    [addDose, now, patient.id],
  );

  return { record };
}
