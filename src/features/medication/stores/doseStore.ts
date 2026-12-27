import { create } from 'zustand';
import { recordDose, deleteDose } from '@/features/medication/mocks/fakeApi';
import type { DoseLog } from '@/features/medication/model/types';

const UNDO_WINDOW_MS = 5000;

/** 스토어가 들고 있는 값: 액션은 전부 `actions` 아래로 모은다. */
interface DoseState {
  logs: DoseLog[];
  pendingUndo: DoseLog | null; // 방금 성공한 기록: 5초간 실행 취소 가능 (D4)
  error: string | null;
  failNext: boolean; // 데모: 다음 저장 요청을 실패시킨다 (롤백 시연용)
}

interface DoseActions {
  seed: (logs: DoseLog[]) => void;
  addDose: (log: DoseLog) => Promise<void>;
  undoLast: () => Promise<void>;
  dismissError: () => void;
  setFailNext: (v: boolean) => void;
}

export type DoseStore = DoseState & { actions: DoseActions };

/**
 * 복약 로그 스토어.
 *
 * 쌓기 · 되돌리기 · 실패 알림이 서로의 필드를 함께 쓰기 때문에(저장 실패는 logs와 error를,
 * 실행 취소는 logs와 pendingUndo를 동시에 건드린다) 슬라이스로 나누지 않는다.
 * 액션만 한 덩어리(`actions`)로 모아, 컴포넌트가 값은 좁게 구독하고 액션은 한 번에
 * 꺼내 쓰게 한다(`actions` 객체는 교체되지 않는다).
 */
export const useDoseStore = create<DoseStore>((set, get) => {
  // 실패 주입은 일회용이다. 꺼내는 즉시 꺼서, 체크박스가 실제 상태와 어긋나지 않게 한다.
  const takeFailure = () => {
    if (!get().failNext) return false;
    set({ failNext: false });
    return true;
  };

  return {
    logs: [],
    pendingUndo: null,
    error: null,
    failNext: false,

    actions: {
      seed: (logs) => set({ logs, pendingUndo: null, error: null }),

      dismissError: () => set({ error: null }),

      setFailNext: (failNext) => set({ failNext }),

      addDose: async (log) => {
        // ID가 같으면 같은 화면에서 나온 연타다(ID는 버튼이 나타날 때 정해진다).
        // 진통제에서 이걸 막지 않으면 오탭 한 번이 '복용 2회 + 간격 미달 위반'을 만든다.
        // 진통제를 시각으로 거르지 않는 이유: 간격 확인을 거친 두 번째 복용도 시각이 같을 수 있다.
        // 슬롯 기록은 시각으로도 거른다. '연락 안 됨'은 눌러도 버튼이 남아 새 ID로 또 눌린다.
        const duplicate = get().logs.some(
          (l) =>
            l.id === log.id ||
            (log.slotTime !== undefined &&
              l.patientId === log.patientId &&
              l.status === log.status &&
              l.slotTime === log.slotTime &&
              l.at === log.at),
        );
        if (duplicate) return;

        set((s) => ({ logs: [...s.logs, log], error: null })); // 낙관적 반영

        try {
          await recordDose(log, takeFailure());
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

      // 40명 목록에서 오탭 한 번이 의료 기록을 오염시키면 안 되므로,
      // 저장 성공 직후 잠깐 동안 취소할 길을 열어 둔다.
      undoLast: async () => {
        const target = get().pendingUndo;
        if (!target) return;

        const at = get().logs.findIndex((l) => l.id === target.id);
        if (at < 0) return;

        set((s) => ({ logs: s.logs.filter((l) => l.id !== target.id), pendingUndo: null })); // 낙관적 제거

        try {
          await deleteDose(target.id, takeFailure());
        } catch {
          // 끝이 아니라 원래 자리에 되돌린다. PRN의 '확인함 이후 새 복용'은 시각이 아니라
          // 배열 순서로 판정하므로(D10), 삭제를 기다리는 400ms 사이에 들어온 기록보다
          // 뒤로 붙으면 확인함이 그 기록보다 나중 것으로 읽혀 판정이 뒤집힌다.
          set((s) => ({
            logs: [...s.logs.slice(0, at), target, ...s.logs.slice(at)],
            error: '실행 취소에 실패했어요.',
          }));
        }
      },
    },
  };
});
