import { BTN_DANGER, BTN_NEUTRAL } from './buttonStyles';

/**
 * 화면에서 유일하게 마찰을 두는 곳 — 간격이 안 된 복용을 대신 기록하려 할 때 (D4).
 * 일상 동작에는 확인창을 두지 않는다.
 */
export const EarlyDoseConfirm = ({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) => (
  <>
    <p className="mt-2 text-[13px] font-bold text-danger">아직 복용 간격이 안 됐어요. 그래도 기록할까요?</p>
    <div className="mt-2 flex gap-2">
      <button className={`${BTN_DANGER} flex-1`} onClick={onConfirm}>
        기록
      </button>
      <button className={`${BTN_NEUTRAL} flex-1`} onClick={onCancel}>
        취소
      </button>
    </div>
  </>
);
