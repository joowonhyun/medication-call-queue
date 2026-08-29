import type { DoseLog } from '@/features/medication/model/types';

/** 스토어가 들고 있는 값 — 액션은 전부 `actions` 아래로 모은다. */
export interface DoseState {
  logs: DoseLog[];
  pendingUndo: DoseLog | null; // 방금 성공한 기록 — 5초간 실행 취소 가능 (D4)
  error: string | null;
}

export interface DoseActions {
  seed: (logs: DoseLog[]) => void;
  addDose: (log: DoseLog) => Promise<void>;
  undoLast: () => Promise<void>;
  dismissError: () => void;
}

export type DoseStore = DoseState & { actions: DoseActions };
