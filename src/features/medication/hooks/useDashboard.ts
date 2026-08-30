import { useMemo } from 'react';
import type { Patient } from '@/features/medication/model/types';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { type PatientAssessment } from '@/features/medication/model/assessment/types';
import { summarize } from '@/features/medication/model/stats';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore } from '@/features/medication/store/clockStore';
import { useSortSnapshot } from './useSortSnapshot';

/**
 * 대시보드가 화면에 필요로 하는 것들을 한 번에 묶어 준다.
 * 판정·집계는 (환자, 로그, 현재 시각)의 파생값이라 저장하지 않고 매번 계산하고,
 * 순서만 useSortSnapshot이 굳힌다.
 */
export const useDashboard = (patients: Patient[]) => {
  const logs = useDoseStore((s) => s.logs);
  const now = useClockStore((s) => s.now);

  const assessments = useMemo(
    () => new Map<string, PatientAssessment>(patients.map((p) => [p.id, assessPatient(p, logs, now)])),
    [patients, logs, now],
  );

  const stats = useMemo(() => summarize(patients, assessments), [patients, assessments]);
  const { order, resort } = useSortSnapshot(patients, assessments, now);

  return { assessments, stats, order, resort };
};
