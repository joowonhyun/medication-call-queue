import type { Patient } from '@/features/medication/model/types';
import { useDoseStore } from '@/features/medication/stores/doseStore';

/** 방금 한 기록의 결과 안내. 저장됐으면 취소를, 실패했으면 닫기를 준다. */
export const useRecordNotice = (patients: Patient[]) => {
  const pendingUndo = useDoseStore((s) => s.pendingUndo);
  const error = useDoseStore((s) => s.error);
  const { undoLast, dismissError } = useDoseStore((s) => s.actions);

  if (error) return { isError: true, message: error, actionLabel: '닫기', act: dismissError };
  if (!pendingUndo) return null;

  // 화면은 이미 다음 사람으로 넘어가 있다. 누구의 기록을 취소하는지 이름으로 말한다.
  const name = patients.find((p) => p.id === pendingUndo.patientId)?.name;
  return {
    isError: false,
    message: name ? `${name} 님 결과를 기록했어요` : '결과를 기록했어요',
    actionLabel: '취소',
    act: () => void undoLast(),
  };
};
