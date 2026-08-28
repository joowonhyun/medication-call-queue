import { useState } from 'react';
import { SKIP_REASONS } from '@/features/medication/model/types';
import type { SlotView } from '@/features/medication/model/assessment';
import type { DoseEntry } from '@/features/medication/hooks/useDoseRecorder';
import { fmtTime } from '@/shared/clock/time';
import { BTN_ATTEMPT, BTN_NEUTRAL, BTN_PRIMARY } from './buttonStyles';

const SLOT_LABEL = { TAKEN: '복용', SKIPPED: '건너뜀', UNVERIFIED: '확인 필요', DUE: '복용 시간', UPCOMING: '예정' } as const;

const SLOT_TONE = {
  TAKEN: 'text-primary',
  SKIPPED: 'text-ink-mute',
  UNVERIFIED: 'text-danger',
  DUE: 'text-warn',
  UPCOMING: 'text-ink-mute',
} as const;

const slotNote = (slot: SlotView) =>
  [
    slot.log?.skipReason ? `(${slot.log.skipReason})` : '',
    slot.log?.source === 'CAREGIVER' ? '대리기록' : '',
    slot.attemptedAt ? `연락 시도 ${fmtTime(slot.attemptedAt)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

/** 한 도즈(슬롯) 한 줄. 사유를 고르는 중인지는 이 줄의 문제라 여기서 들고 있는다. */
export const SlotRow = ({ slot, record }: { slot: SlotView; record: (entry: DoseEntry) => void }) => {
  const [skipping, setSkipping] = useState(false);
  const actionable = slot.status === 'UNVERIFIED' || slot.status === 'DUE';

  return (
    <li className="rounded-btn bg-fill px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2">
        <span className="text-[15px] font-bold tabular-nums">{slot.time}</span>
        <span className={`text-[15px] font-semibold ${SLOT_TONE[slot.status]}`}>{SLOT_LABEL[slot.status]}</span>
        <span className="text-[13px] font-medium text-ink-mute">{slotNote(slot)}</span>
      </div>

      {actionable &&
        (skipping ? (
          <div className="mt-2">
            {/* 사유를 고르다 말고 빠져나올 길이 있어야 한다 — 잘못 눌렀다고 기록을 남기게 두지 않는다. */}
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-ink-mute">건너뛰는 이유</span>
              <button
                className="ml-auto -my-1 h-12 px-2 text-[13px] font-semibold text-ink-mute active:text-ink-sub"
                onClick={() => setSkipping(false)}
              >
                취소
              </button>
            </div>
            <div className="flex gap-2">
              {SKIP_REASONS.map((reason) => (
                <button
                  key={reason}
                  className={`${BTN_NEUTRAL} flex-1 px-1 text-[13px]`}
                  onClick={() => {
                    record({ status: 'SKIPPED', slotTime: slot.time, skipReason: reason });
                    setSkipping(false);
                  }}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-2 flex gap-2">
            <button className={`${BTN_PRIMARY} flex-1`} onClick={() => record({ status: 'TAKEN', slotTime: slot.time })}>
              먹었음
            </button>
            <button className={`${BTN_NEUTRAL} flex-1`} onClick={() => setSkipping(true)}>
              건너뜀
            </button>
            {/* 유예 안(DUE)에는 알람이 일하는 중이라 담당자가 개입할 일이 아니다 (P2) */}
            {slot.status === 'UNVERIFIED' && (
              <button
                className={`${BTN_ATTEMPT} flex-1`}
                onClick={() => record({ status: 'UNREACHED', slotTime: slot.time })}
              >
                연락 안 됨
              </button>
            )}
          </div>
        ))}
    </li>
  );
};
