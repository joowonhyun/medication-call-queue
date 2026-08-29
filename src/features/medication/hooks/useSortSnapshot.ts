import { useEffect, useState } from 'react';
import type { Patient } from '@/features/medication/model/types';
import { compareAssessments } from '@/features/medication/model/assessment/compare';
import { type PatientAssessment } from '@/features/medication/model/assessment/types';

/**
 * 목록의 '순서'만 굳혀 두는 훅.
 *
 * 정렬 키가 곧 판정이라 매 렌더 정렬하면 [먹었음]을 누른 카드가 손끝에서 목록 밖으로 튀고,
 * 그 자리에 다음 카드가 올라와 연속 처리 중 오탭이 난다. 5초 실행 취소를 누르려면
 * 방금 누른 카드가 그 자리에 있어야 한다는 이유도 있다 (D5).
 *
 * 그래서 표시(판정)는 실시간, 배치(순서)는 스냅샷으로 나눈다.
 * 다시 뜨는 시점은 두 가지뿐: 가상 시간 변경, 명시적 새로고침.
 */
export const useSortSnapshot = (
  patients: Patient[],
  assessments: Map<string, PatientAssessment>,
  now: number,
) => {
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

  return { order, resort };
};
