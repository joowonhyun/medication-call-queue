import { fmtDuration, fmtTime } from '@/shared/clock/time';
import { SLOT_TEXT, type AdhdDetail, type PainkillerDetail, type SlotView } from '@/features/medication/model/assessment/types';
import type { CallEntry } from './callQueue';
import { resolveTargetSlot } from './callSteps';
import { formatFollowUp } from './formatFollowUp';
import type { ContactOutcome } from './types';

export interface CallCardText {
  about: string; // 나이와 약
  title: string; // 왜 전화하는가
  short: string; // 같은 이유를 목록 한 줄에 맞게 줄인 말
  facts: string[];
  needsCall: boolean; // 전화 버튼을 보일지
  isDanger: boolean; // 빨강으로 말할지. 진통제를 잘못 먹어 전화할 사람만이다
}

type Reason = Pick<CallCardText, 'title' | 'short' | 'facts'>;

const CONTACT_TEXT = {
  TAKEN_ON_CALL: '전화받고 먹음',
  ALREADY_TAKEN: '이미 먹었다고 함',
} as const satisfies Record<ContactOutcome, string>;

export const formatSlot = ({ time, status, log }: SlotView) => {
  const text = log?.contactOutcome ? CONTACT_TEXT[log.contactOutcome] : SLOT_TEXT[status];
  return `${time} ${text}${log?.skipReason ? `(${log.skipReason})` : ''}`;
};

const formatAdhdReason = (detail: AdhdDetail): Omit<Reason, 'facts'> => {
  const target = resolveTargetSlot(detail);
  if (target?.status === 'UNVERIFIED') return { title: `${target.time} 약을 먹었는지 몰라요`, short: `${target.time} 약 기록 없음` };
  if (target) return { title: `${target.time} 약을 먹을 시간이에요`, short: `${target.time} 약 먹을 시간` };
  const next = detail.slots.find((s) => s.status === 'UPCOMING');
  if (next) return { title: `다음 약은 ${next.time}이에요`, short: `다음 약 ${next.time}` };
  return { title: '오늘 약은 모두 확인했어요', short: '오늘 약 모두 확인' };
};

const formatAdhd = (detail: AdhdDetail): Reason => {
  const target = resolveTargetSlot(detail);
  const facts: string[] = [];
  if (target?.status === 'UNVERIFIED') facts.push('먹을 시간이 1시간 넘게 지났는데 기록이 없어요.');
  if (target?.attemptedAt) facts.push(`${fmtTime(target.attemptedAt)}에 전화했지만 안 받았어요.`);
  // 시각과 먹었는지는 시간 줄이 보여 준다. 어떻게 확인했는지와 안 먹은 이유는 글로만 알 수 있다.
  if (detail.slots.some((s) => s.log)) facts.push(`오늘 약: ${detail.slots.map(formatSlot).join(', ')}`);
  return { ...formatAdhdReason(detail), facts };
};

/** 간격을 어긴 것 중 가장 짧았던 것을 말한다. 어긴 적이 없으면 null이다. */
const formatTooSoon = ({ doses }: PainkillerDetail) => {
  const gaps = doses.flatMap((d) => (d.isTooSoon && d.sinceLast !== null ? [d.sinceLast] : []));
  if (gaps.length === 0) return null;
  const shortest = Math.min(...gaps);
  return shortest < 60_000 ? '곧바로 또' : `${fmtDuration(shortest)} 만에 또`;
};

const formatPainkillerReason = (detail: PainkillerDetail, tooSoon: string | null): Omit<Reason, 'facts'> => {
  const { overMax, dosesToday, maxDailyDoses, minIntervalHours } = detail;
  if (overMax) return { title: '하루에 먹을 수 있는 횟수를 넘겼어요', short: '하루 횟수 넘김' };
  if (tooSoon) return { title: `${minIntervalHours}시간마다 먹을 약을 ${tooSoon} 먹었어요`, short: `${tooSoon} 먹음` };
  if (dosesToday === maxDailyDoses) return { title: '오늘 먹을 수 있는 횟수를 다 썼어요', short: '오늘 횟수 다 씀' };
  if (dosesToday > 0) return { title: `오늘 ${dosesToday}번 먹었어요`, short: `오늘 ${dosesToday}번 먹음` };
  return { title: '오늘은 먹은 기록이 없어요', short: '먹은 기록 없음' };
};

const formatPainkiller = (detail: PainkillerDetail): Reason => {
  const { overMax, dosesToday, maxDailyDoses, minIntervalHours, nextDoseAt, ackedAt, attemptedAt } = detail;
  const tooSoon = formatTooSoon(detail);
  const facts = [
    dosesToday === 0
      ? '필요할 때만 먹는 약이라 기록이 없어도 전화할 일로 보지 않아요.'
      : `하루 ${maxDailyDoses}번까지인 약을 오늘 ${dosesToday}번 먹었어요.`,
  ];
  if (overMax && tooSoon) facts.push(`${minIntervalHours}시간마다 먹을 약을 ${tooSoon} 먹었어요.`); // 제목은 횟수만 말했다
  if (tooSoon && dosesToday === maxDailyDoses) facts.push('오늘 먹을 수 있는 횟수를 다 썼어요.'); // 제목은 간격만 말했다
  if (nextDoseAt !== null) facts.push(`${minIntervalHours}시간 간격으로 세면 다음은 ${fmtTime(nextDoseAt)}부터예요.`);
  if (attemptedAt !== null) facts.push(`${fmtTime(attemptedAt)}에 전화했지만 안 받았어요.`);
  if (ackedAt !== null) facts.push(`${fmtTime(ackedAt)}에 통화로 확인했어요.`);
  return { ...formatPainkillerReason(detail, tooSoon), facts };
};

/** 판정을 사람이 읽는 말로 바꾸는 유일한 곳. 사실만 적고 먹어도 되는지는 말하지 않는다. */
export const formatCallCard = ({ patient, assessment, followUp }: CallEntry, now: number): CallCardText => {
  const { level, detail } = assessment;
  const { title, short, facts } = detail.kind === 'ADHD' ? formatAdhd(detail) : formatPainkiller(detail);
  const needsCall = level === 'URGENT';
  return {
    about: `${patient.age}세, ${patient.medName}`,
    title,
    short,
    facts: followUp ? [...facts, formatFollowUp(followUp, now)] : facts,
    needsCall,
    isDanger: needsCall && detail.kind === 'PAINKILLER',
  };
};
