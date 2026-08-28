'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Patient } from '../model/types';
import { assessPatient, compareAssessments, type PatientAssessment } from '../model/assessment';
import { summarize } from '../model/stats';
import { useDoseStore } from '../store/doseStore';
import { useClockStore } from '@/shared/clock/clockStore';

/**
 * 대시보드의 파생 상태를 한 곳에서 만든다.
 * - 판정/집계는 (환자, 로그, 현재 시각)의 파생값이라 저장하지 않고 매번 계산한다.
 * - 정렬 순서만 스냅샷으로 굳힌다 — 체크한 직후 행이 튀면 오탭이 난다 (D5).
 *   재정렬 트리거는 명시적 새로고침과 가상 시간 변경뿐이다.
 */
export const useDashboard = (patients: Patient[]) => {
  const logs = useDoseStore((s) => s.logs);
  const now = useClockStore((s) => s.now);

  const assessments = useMemo(
    () => new Map<string, PatientAssessment>(patients.map((p) => [p.id, assessPatient(p, logs, now)])),
    [patients, logs, now],
  );

  const stats = useMemo(() => summarize(patients, assessments), [patients, assessments]);

  const [order, setOrder] = useState<string[]>([]);
  const resort = () => {
    // oxlint-disable-next-line react/set-state-in-effect -- 순서를 '굳히는' 것이 목적이라 렌더 중 파생값으로 만들면 안 된다
    setOrder(
      [...patients]
        .sort((a, b) => compareAssessments(assessments.get(a.id)!, assessments.get(b.id)!))
        .map((p) => p.id),
    );
  };

  // 시간이 바뀌면 판정 자체가 달라지므로 순서도 다시 잡는다.
  useEffect(resort, [now]); // oxlint-disable-line react-hooks/exhaustive-deps -- 스냅샷은 시간이 바뀔 때만 다시 뜬다

  return { assessments, stats, order, resort };
}
