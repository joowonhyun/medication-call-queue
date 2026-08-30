import { useDoseStore } from '@/features/medication/store/doseStore';

export const UndoToast = () => {
  const pendingUndo = useDoseStore((s) => s.pendingUndo);
  const error = useDoseStore((s) => s.error);
  const { undoLast, dismissError } = useDoseStore((s) => s.actions);
  if (!pendingUndo && !error) return null;

  return (
    <div
      role={error ? 'alert' : 'status'}
      aria-live={error ? 'assertive' : 'polite'}
      className="fixed inset-x-5 bottom-28 z-20 mx-auto flex max-w-md items-center gap-3 rounded-card bg-ink px-5 py-4 text-white shadow-card"
    >
      {error ? (
        <>
          <span className="text-[15px] font-medium">{error}</span>
          <button className="ml-auto text-[15px] font-bold text-danger" onClick={dismissError}>
            닫기
          </button>
        </>
      ) : (
        <>
          <span className="text-[15px] font-medium">기록했어요</span>
          <button className="ml-auto text-[15px] font-bold text-primary" onClick={() => void undoLast()}>
            실행 취소
          </button>
        </>
      )}
    </div>
  );
}
