import type { StateCreator } from 'zustand';
import type { DoseStore } from '@/features/medication/store/types';

interface ErrorSlice {
  error: DoseStore['error'];
  actions: Pick<DoseStore['actions'], 'dismissError'>;
}

/** 실패를 알리는 쪽. 에러 문구는 사용자가 닫을 때까지 남는다. */
export const createErrorSlice: StateCreator<DoseStore, [], [], ErrorSlice> = (set) => ({
  error: null,
  actions: {
    dismissError: () => set({ error: null }),
  },
});
