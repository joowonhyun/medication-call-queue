import { create } from 'zustand';
import { createErrorSlice } from './slices/errorSlice';
import { createLogsSlice } from './slices/logsSlice';
import { createUndoSlice } from './slices/undoSlice';
import type { DoseStore } from './types';

/**
 * 복약 로그 스토어.
 *
 * 쌓기(logs) · 되돌리기(undo) · 실패 알림(error)을 슬라이스로 나눠 두고,
 * 액션은 한 덩어리(`actions`)로 모은다 — 컴포넌트가 값은 좁게 구독하고
 * 액션은 한 번에 꺼내 쓰게 하기 위해서다(`actions` 객체는 교체되지 않는다).
 */
export const useDoseStore = create<DoseStore>((...args) => {
  const logs = createLogsSlice(...args);
  const undo = createUndoSlice(...args);
  const error = createErrorSlice(...args);

  return {
    logs: logs.logs,
    pendingUndo: undo.pendingUndo,
    error: error.error,
    actions: { ...logs.actions, ...undo.actions, ...error.actions },
  };
});
