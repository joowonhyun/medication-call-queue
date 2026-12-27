import { useState } from 'react';
import type { SlotView } from '@/features/medication/model/assessment/types';
import type { ContactOutcome } from '@/features/medication/model/types';
import type { DoseEntry } from '@/features/medication/hooks/useDoseRecorder';
import { fmtTime } from '@/shared/clock/time';
import { BTN_ATTEMPT, BTN_NEUTRAL, BTN_PRIMARY } from './buttonStyles';
import { SkipReasonPicker } from './SkipReasonPicker';

const SLOT_LABEL = { TAKEN: '복용', SKIPPED: '건너뜀', UNVERIFIED: '확인 필요', DUE: '복용 시간', UPCOMING: '예정' } as const;

const SLOT_TONE = {
  TAKEN: 'text-primary',
  SKIPPED: 'text-ink-mute',
  UNVERIFIED: 'text-danger',
  DUE: 'text-warn',
  UPCOMING: 'text-ink-mute',
} as const;

const CONTACT_NOTE = { TAKEN_ON_CALL: '전화 후 복용', ALREADY_TAKEN: '이미 복용함' } as const satisfies Record<ContactOutcome, string>;

const slotNote = (slot: SlotView) =>
  [
    slot.log?.skipReason ? `(${slot.log.skipReason})` : '',
    slot.log?.contactOutcome ? CONTACT_NOTE[slot.log.contactOutcome] : '',
    slot.log?.source === 'CAREGIVER' ? '대리기록' : '',
    slot.attemptedAt ? `연락 시도 ${fmtTime(slot.attemptedAt)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

/** 한 도즈(슬롯) 한 줄. 사유를 고르는 중인지는 이 줄의 문제라 여기서 들고 있는다. */
export const SlotRow = ({ slot, record }: { slot: SlotView; record: (entry: DoseEntry) => void }) => {
  const [skipping, setSkipping] = useState(false);
  const actionable = slot.status === 'UNVERIFIED' || slot.status === 'DUE';
  const recordContact = (contactOutcome: ContactOutcome) => record({ status: 'TAKEN', slotTime: slot.time, contactOutcome });

  return (
    <li className="rounded-btn bg-fill px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2">
        <span className="text-[15px] font-bold tabular-nums">{slot.time}</span>
        <span className={`text-[15px] font-semibold ${SLOT_TONE[slot.status]}`}>{SLOT_LABEL[slot.status]}</span>
        <span className="text-[13px] font-medium text-ink-mute">{slotNote(slot)}</span>
      </div>

      {actionable &&
        (skipping ? (
          <SkipReasonPicker
            onPick={(reason) => {
              record({ status: 'SKIPPED', slotTime: slot.time, skipReason: reason });
              setSkipping(false);
            }}
            onCancel={() => setSkipping(false)}
          />
        ) : (
          // 두 칸 격자라 복용 시간(2개)은 한 줄, 확인 필요(4개)는 2x2가 된다. 390px에서 네 개는 한 줄에 안 들어간다.
          <div className="mt-2 grid grid-cols-2 gap-2">
            {slot.status === 'DUE' && (
              <button className={BTN_PRIMARY} onClick={() => record({ status: 'TAKEN', slotTime: slot.time })}>
                먹었음
              </button>
            )}
            {slot.status === 'UNVERIFIED' && (
              <>
                <button className={BTN_PRIMARY} onClick={() => recordContact('TAKEN_ON_CALL')}>
                  전화받고 먹었어요
                </button>
                <button className={BTN_PRIMARY} onClick={() => recordContact('ALREADY_TAKEN')}>
                  이미 먹었대요
                </button>
              </>
            )}
            <button className={BTN_NEUTRAL} onClick={() => setSkipping(true)}>
              건너뜀
            </button>
            {/* 유예 안(DUE)에는 알람이 일하는 중이라 담당자가 개입할 일이 아니다 (P2) */}
            {slot.status === 'UNVERIFIED' && (
              <button
                className={BTN_ATTEMPT}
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
