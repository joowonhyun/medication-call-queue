import { fmtTime } from '@/shared/clock/time';
import { SLOT_TEXT, type AdhdDetail, type PainkillerDetail, type SlotView } from '@/features/medication/model/assessment/types';
import type { CallEntry } from './callQueue';
import { resolveTargetSlot } from './callSteps';
import { formatFollowUp } from './formatFollowUp';
import type { ContactOutcome } from './types';

export interface CallCardText {
  about: string; // 나이와 약
  title: string; // 왜 전화하는가. 목록의 한 줄로도 쓴다
  facts: string[];
  needsCall: boolean; // 전화 버튼을 보일지
}

type Reason = Pick<CallCardText, 'title' | 'facts'>;

const CONTACT_TEXT = {
  TAKEN_ON_CALL: '전화받고 먹음',
  ALREADY_TAKEN: '이미 먹었다고 함',
} as const satisfies Record<ContactOutcome, string>;

const formatSlot = ({ time, status, log }: SlotView) => {
  const text = log?.contactOutcome ? CONTACT_TEXT[log.contactOutcome] : SLOT_TEXT[status];
  return `${time} ${text}${log?.skipReason ? `(${log.skipReason})` : ''}`;
};

const formatAdhdTitle = (detail: AdhdDetail) => {
  const target = resolveTargetSlot(detail);
  if (target?.status === 'UNVERIFIED') return `${target.time} 약을 먹었는지 몰라요`;
  if (target) return `${target.time} 약을 먹을 시간이에요`;
  const next = detail.slots.find((s) => s.status === 'UPCOMING');
  return next ? `다음 약은 ${next.time}이에요` : '오늘 약은 모두 확인했어요';
};

const formatAdhd = (detail: AdhdDetail): Reason => {
  const target = resolveTargetSlot(detail);
  const facts: string[] = [];
  if (target?.status === 'UNVERIFIED') facts.push('먹을 시간이 1시간 넘게 지났는데 기록이 없습니다.');
  if (target?.attemptedAt) facts.push(`${fmtTime(target.attemptedAt)}에 전화했지만 받지 않았습니다.`);
  // 하루 한 번인 약은 위 문장이 이미 다 말했다.
  if (!target || detail.slots.length > 1) facts.push(`오늘 약: ${detail.slots.map(formatSlot).join(', ')}`);
  return { title: formatAdhdTitle(detail), facts };
};

const formatPainkillerTitle = ({ overMax, intervalViolations, dosesToday, maxDailyDoses }: PainkillerDetail) => {
  if (overMax) return '하루에 먹을 수 있는 횟수를 넘겼어요';
  if (intervalViolations > 0) return '약을 너무 자주 먹었어요';
  if (dosesToday === maxDailyDoses) return '오늘 먹을 수 있는 횟수를 다 썼어요';
  return dosesToday > 0 ? `오늘 ${dosesToday}번 먹었어요` : '오늘은 먹은 기록이 없어요';
};

const formatPainkiller = (detail: PainkillerDetail): Reason => {
  const { dosesToday, maxDailyDoses, intervalViolations, minIntervalHours, lastTakenAt, nextAllowedAt, ackedAt, attemptedAt } = detail;
  const facts: string[] = [];
  if (intervalViolations > 0) facts.push(`${minIntervalHours}시간 간격을 ${intervalViolations}번 어겼습니다.`);
  facts.push(
    lastTakenAt === null
      ? '필요할 때만 먹는 약이라 기록이 없어도 전화할 일로 보지 않습니다.'
      : `하루 ${maxDailyDoses}번까지인 약을 오늘 ${dosesToday}번 먹었고, 마지막은 ${fmtTime(lastTakenAt)}입니다.`,
  );
  if (nextAllowedAt !== null) facts.push(`${minIntervalHours}시간 간격으로 세면 다음은 ${fmtTime(nextAllowedAt)}부터입니다.`);
  if (attemptedAt !== null) facts.push(`${fmtTime(attemptedAt)}에 전화했지만 받지 않았습니다.`);
  if (ackedAt !== null) facts.push(`${fmtTime(ackedAt)}에 통화로 확인했습니다.`);
  return { title: formatPainkillerTitle(detail), facts };
};

/** 판정을 사람이 읽는 말로 바꾸는 유일한 곳. 사실만 적고 먹어도 되는지는 말하지 않는다. */
export const formatCallCard = ({ patient, assessment: { level, detail }, followUp }: CallEntry, now: number): CallCardText => {
  const { title, facts } = detail.kind === 'ADHD' ? formatAdhd(detail) : formatPainkiller(detail);
  return {
    about: `${patient.age}세, ${patient.medName} (${patient.type === 'ADHD' ? 'ADHD' : '진통제'})`,
    title,
    facts: followUp ? [...facts, formatFollowUp(followUp, now)] : facts,
    needsCall: level === 'URGENT',
  };
};
