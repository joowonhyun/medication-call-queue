import { useState } from 'react';
import type { DoseLog, Patient } from '@/features/medication/model/types';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore } from '@/features/medication/store/clockStore';
import { nextLogId } from '@/shared/utils/id';

export type DoseEntry = Omit<DoseLog, 'id' | 'patientId' | 'source' | 'at'>;

/**
 * 카드에서 누른 기록은 전부 담당자의 대리 기록이고(D4), 시각은 가상 시계에서만 나온다.
 * 컴포넌트가 스토어 두 개를 직접 알지 않도록 이 훅 하나로 묶는다.
 *
 * ID는 누를 때가 아니라 버튼이 화면에 나타날 때 정해 둔다. 갱신 전 화면을 보고 누른 연타는
 * 같은 ID로 가서 한 번만 남고, 갱신된 화면에서 다시 확인하고 누른 기록은 새 ID로 남는다.
 */
export const useDoseRecorder = (patient: Patient) => {
  const now = useClockStore((s) => s.now);
  const addDose = useDoseStore((s) => s.actions.addDose);
  const [logId, setLogId] = useState(nextLogId);

  const record = (entry: DoseEntry) => {
    void addDose({ ...entry, at: now, id: logId, patientId: patient.id, source: 'CAREGIVER' });
    setLogId(nextLogId());
  };

  return { record };
};
