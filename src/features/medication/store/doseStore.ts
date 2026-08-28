import { create } from 'zustand';
import type { DoseLog } from '@/features/medication/model/types';
import { recordDose, deleteDose } from '@/features/medication/data/fakeApi';

const UNDO_WINDOW_MS = 5000;

interface DoseState {
  logs: DoseLog[];
  pendingUndo: DoseLog | null; // 방금 성공한 기록 — 5초간 실행 취소 가능 (D4)
  error: string | null;
  seed: (logs: DoseLog[]) => void;
  addDose: (log: DoseLog) => Promise<void>;
  undoLast: () => Promise<void>;
  dismissError: () => void;
}

let undoTimer: ReturnType<typeof setTimeout> | null = null;

export const useDoseStore = create<DoseState>((set, get) => ({
  logs: [],
  pendingUndo: null,
  error: null,

  seed: (logs) => set({ logs, pendingUndo: null, error: null }),

  addDose: async (log) => {
    // 같은 가상 시각에 같은 기록이 또 들어오면 버린다.
    // 시계가 멈춰 있으므로 연타(같은 버튼 두 번)는 항상 같은 at으로 도착하고,
    // 두 번째 탭은 첫 탭의 결과가 반영되기 전 화면을 보고 눌린 것이다.
    // 진통제에서 이걸 막지 않으면 오탭 한 번이 '복용 2회 + 간격 미달 위반'을 만든다.
    const duplicate = get().logs.some(
      (l) => l.patientId === log.patientId && l.status === log.status && l.slotTime === log.slotTime && l.at === log.at,
    );
    if (duplicate) return;

    set((s) => ({ logs: [...s.logs, log], error: null })); // 낙관적 반영
    try {
      await recordDose(log);
      if (undoTimer) clearTimeout(undoTimer);
      set({ pendingUndo: log });
      undoTimer = setTimeout(() => set({ pendingUndo: null }), UNDO_WINDOW_MS);
    } catch {
      set((s) => ({ logs: s.logs.filter((l) => l.id !== log.id), error: '저장에 실패했어요. 다시 시도해 주세요.' })); // 롤백
    }
  },

  undoLast: async () => {
    const target = get().pendingUndo;
    if (!target) return;
    if (undoTimer) clearTimeout(undoTimer);
    set((s) => ({ logs: s.logs.filter((l) => l.id !== target.id), pendingUndo: null })); // 낙관적 제거
    try {
      await deleteDose(target.id);
    } catch {
      set((s) => ({ logs: [...s.logs, target], error: '실행 취소에 실패했어요.' })); // 복원
    }
  },

  dismissError: () => set({ error: null }),
}));
