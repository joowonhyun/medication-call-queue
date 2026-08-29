import { SKIP_REASONS } from '@/features/medication/model/types';
import { BTN_NEUTRAL } from './buttonStyles';

/**
 * 건너뛴 이유를 고른다. 자유 입력이 아니라 고정 선택지인 이유는,
 * 집계되지 않는 텍스트는 '왜 안 먹었는가'에 대한 다음 판단에 쓰이지 못하기 때문이다.
 * 고르다 말고 빠져나올 길(취소)을 함께 둔다 — 잘못 눌렀다고 기록을 남기게 두지 않는다.
 */
export const SkipReasonPicker = ({
  onPick,
  onCancel,
}: {
  onPick: (reason: string) => void;
  onCancel: () => void;
}) => (
  <div className="mt-2">
    <div className="flex items-center gap-2">
      <span className="text-[13px] font-medium text-ink-mute">건너뛰는 이유</span>
      <button
        className="ml-auto -my-1 h-12 px-2 text-[13px] font-semibold text-ink-mute active:text-ink-sub"
        onClick={onCancel}
      >
        취소
      </button>
    </div>
    <div className="flex gap-2">
      {SKIP_REASONS.map((reason) => (
        <button key={reason} className={`${BTN_NEUTRAL} flex-1 px-1 text-[13px]`} onClick={() => onPick(reason)}>
          {reason}
        </button>
      ))}
    </div>
  </div>
);
