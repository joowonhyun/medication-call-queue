import type { StateCreator } from 'zustand';
import { deleteDose } from '@/features/medication/data/fakeApi';
import type { DoseStore } from '@/features/medication/store/types';

interface UndoSlice {
  pendingUndo: DoseStore['pendingUndo'];
  actions: Pick<DoseStore['actions'], 'undoLast'>;
}

/**
 * 되돌리는 쪽. 40명 목록에서 오탭 한 번이 의료 기록을 오염시키면 안 되므로,
 * 저장 성공 직후 잠깐 동안 취소할 길을 열어 둔다.
 */
export const createUndoSlice: StateCreator<DoseStore, [], [], UndoSlice> = (set, get) => ({
  pendingUndo: null,

  actions: {
    undoLast: async () => {
      const target = get().pendingUndo;
      if (!target) return;

      set((s) => ({ logs: s.logs.filter((l) => l.id !== target.id), pendingUndo: null })); // 낙관적 제거

      try {
        await deleteDose(target.id);
      } catch {
        set((s) => ({ logs: [...s.logs, target], error: '실행 취소에 실패했어요.' })); // 복원
      }
    },
  },
});
