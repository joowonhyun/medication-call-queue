import { useState } from 'react';
import type { PainkillerDetail } from '@/features/medication/model/assessment';
import { fmtTime } from '@/shared/clock/time';
import type { DoseEntry } from '@/features/medication/hooks/useDoseRecorder';
import { BTN_ACK, BTN_DANGER, BTN_NEUTRAL, BTN_PRIMARY } from './buttonStyles';

export const PainkillerActions = ({
  detail,
  isUrgent,
  record,
}: {
  detail: PainkillerDetail;
  isUrgent: boolean;
  record: (entry: DoseEntry) => void;
}) => {
  // 마찰은 한 곳에만 둔다 — 간격이 안 된 복용을 대신 기록하는 순간 (D4).
  const [confirmEarly, setConfirmEarly] = useState(false);

  return (
    <div className="mt-4 rounded-btn bg-fill px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2">
        <span className="text-[15px] font-bold tabular-nums">
          오늘 {detail.dosesToday}/{detail.maxDailyDoses}회
        </span>
        <span className="text-[13px] font-medium text-ink-mute">
          {detail.lastTakenAt ? `마지막 ${fmtTime(detail.lastTakenAt)}` : '오늘 복용 없음'}
          {detail.nextAllowedAt ? ` · 다음 가능 ${fmtTime(detail.nextAllowedAt)}` : ' · 지금 복용 가능'}
        </span>
      </div>

      {confirmEarly ? (
        <>
          <p className="mt-2 text-[13px] font-bold text-danger">아직 복용 간격이 안 됐어요. 그래도 기록할까요?</p>
          <div className="mt-2 flex gap-2">
            <button
              className={`${BTN_DANGER} flex-1`}
              onClick={() => {
                record({ status: 'TAKEN' });
                setConfirmEarly(false);
              }}
            >
              기록
            </button>
            <button className={`${BTN_NEUTRAL} flex-1`} onClick={() => setConfirmEarly(false)}>
              취소
            </button>
          </div>
        </>
      ) : (
        <div className="mt-2 flex gap-2">
          {/* 이미 벌어진 위반은 복약 체크로 닫을 수 없다 — 확인함으로 닫는다 (D10) */}
          {isUrgent && (
            <button className={`${BTN_ACK} flex-1`} onClick={() => record({ status: 'ACK' })}>
              확인함
            </button>
          )}
          <button
            className={`${BTN_PRIMARY} flex-1`}
            onClick={() => (detail.nextAllowedAt ? setConfirmEarly(true) : record({ status: 'TAKEN' }))}
          >
            먹었음
          </button>
        </div>
      )}
    </div>
  );
}
