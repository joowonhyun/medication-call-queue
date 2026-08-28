import { create } from 'zustand';
import type { DoseLog } from '../model/types';
import { recordDose, deleteDose } from '../data/fakeApi';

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
