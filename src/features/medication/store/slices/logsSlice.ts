import type { StateCreator } from 'zustand';
import { recordDose } from '@/features/medication/data/fakeApi';
import { UNDO_WINDOW_MS } from '@/features/medication/store/constants';
import type { DoseStore } from '@/features/medication/store/types';

interface LogsSlice {
  logs: DoseStore['logs'];
  actions: Pick<DoseStore['actions'], 'seed' | 'addDose'>;
}

/** 기록을 쌓는 쪽. 저장은 낙관적으로 먼저 반영하고, 실패하면 되돌린다. */
export const createLogsSlice: StateCreator<DoseStore, [], [], LogsSlice> = (set, get) => ({
  logs: [],

  actions: {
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
        set({ pendingUndo: log });
        window.setTimeout(() => {
          if (get().pendingUndo?.id === log.id) set({ pendingUndo: null });
        }, UNDO_WINDOW_MS);
      } catch {
        set((s) => ({
          logs: s.logs.filter((l) => l.id !== log.id),
          error: '저장에 실패했어요. 다시 시도해 주세요.',
        })); // 롤백
      }
    },
  },
});
