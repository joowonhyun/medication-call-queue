import { DOSE_STATUS, SKIP_REASONS, type DoseEntry } from './types';
import type { AdhdDetail, PainkillerDetail, PatientAssessment, SlotView } from '@/features/medication/model/assessment/types';

/** 버튼 하나. 누르면 기록하거나(entry), 한 번 더 묻는다(next). */
export type CallAction = { label: string } & ({ entry: DoseEntry } | { next: CallStep });

export interface CallStep {
  prompt: string;
  actions: CallAction[];
  isWarning?: boolean;
  isAfterCall?: boolean; // 전화 버튼 바로 아래라 무엇을 묻는지 따로 적지 않아도 된다
}

/** 지금 물어볼 약. 아직 걸어 보지 않은 것 → 안 받았던 것 → 먹을 시간인 것 순서다. */
export const resolveTargetSlot = ({ slots }: AdhdDetail): SlotView | null => {
  const missed = slots.filter((s) => s.status === 'UNVERIFIED');
  return missed.find((s) => s.attemptedAt === undefined) ?? missed[0] ?? slots.find((s) => s.status === 'DUE') ?? null;
};

const buildSkipAction = (slotTime: string): CallAction => ({
  label: '이번엔 안 먹는대요',
  next: {
    prompt: '안 먹는 이유가 뭐래요?',
    actions: SKIP_REASONS.map((reason) => ({
      label: reason,
      entry: { status: DOSE_STATUS.SKIPPED, slotTime, skipReason: reason },
    })),
  },
});

const buildAdhdStep = (detail: AdhdDetail): CallStep | null => {
  const slot = resolveTargetSlot(detail);
  if (!slot) return null;
  const slotTime = slot.time;

  // 유예 안에는 알람이 일하는 중이라 전화할 일이 아니다. 들은 것만 대신 적는다 (P2).
  if (slot.status === 'DUE') {
    return {
      prompt: '대신 기록하기',
      actions: [{ label: '먹었대요', entry: { status: DOSE_STATUS.TAKEN, slotTime } }, buildSkipAction(slotTime)],
    };
  }
  return {
    prompt: '통화 결과',
    isAfterCall: true,
    actions: [
      { label: '전화받고 먹었어요', entry: { status: DOSE_STATUS.TAKEN, slotTime, contactOutcome: 'TAKEN_ON_CALL' } },
      { label: '이미 먹었대요', entry: { status: DOSE_STATUS.TAKEN, slotTime, contactOutcome: 'ALREADY_TAKEN' } },
      buildSkipAction(slotTime),
      { label: '안 받아요', entry: { status: DOSE_STATUS.UNREACHED, slotTime } },
    ],
  };
};

/** 간격이 안 됐으면 막지 않고 한 번 묻는다. 화면에서 유일하게 마찰을 두는 곳이다 (D4). */
const buildTakenAction = (label: string, { nextAllowedAt, minIntervalHours }: PainkillerDetail): CallAction => {
  const entry: DoseEntry = { status: DOSE_STATUS.TAKEN };
  if (nextAllowedAt === null) return { label, entry };
  return {
    label,
    next: {
      prompt: `아직 ${minIntervalHours}시간이 안 지났어요. 그래도 기록할까요?`,
      actions: [{ label: '기록', entry }],
      isWarning: true,
    },
  };
};

/** 이미 벌어진 위반은 복용 기록으로 닫을 수 없다. 통화로 확인한 것으로 닫는다 (D10). */
const buildPainkillerStep = (detail: PainkillerDetail, needsCall: boolean): CallStep => {
  if (!needsCall) return { prompt: '대신 기록하기', actions: [buildTakenAction('먹었대요', detail)] };
  return {
    prompt: '통화 결과',
    isAfterCall: true,
    actions: [
      { label: '확인했어요', entry: { status: DOSE_STATUS.ACK } },
      buildTakenAction('또 먹었대요', detail),
      { label: '안 받아요', entry: { status: DOSE_STATUS.UNREACHED } },
    ],
  };
};

/** 이 환자에게 지금 물을 것. 기록할 약이 남아 있지 않으면 null이다. */
export const buildCallStep = ({ level, detail }: PatientAssessment): CallStep | null =>
  detail.kind === 'ADHD' ? buildAdhdStep(detail) : buildPainkillerStep(detail, level === 'URGENT');
