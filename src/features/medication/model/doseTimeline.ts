import { SLOT_TEXT, type AdhdDetail, type PainkillerDetail, type SlotStatus } from '@/features/medication/model/assessment/types';
import { fmtTime, slotToMs, startOfDay } from '@/shared/clock/time';
import { DOSE_STATUS } from './types';

/** 점의 모양. 먹음, 너무 일찍 먹음, 기록 없음, 그 밖(아직이거나 안 먹기로 함) */
export type PointLook = 'taken' | 'tooSoon' | 'missed' | 'open';

interface Dose {
  at: number;
  look: PointLook;
  text: string; // 화면 낭독기가 시각 뒤에 읽을 말
}

export interface TimelinePoint extends Omit<Dose, 'at'> {
  id: number;
  time: string;
  percent: number;
  segment: { left: number; width: number } | null; // 직전 약과 너무 가까울 때 그 사이를 잇는 선
}

const MIN_GAP = 15; // 휴대폰 폭에서 시각 글자끼리 겹치지 않는 최소 간격(%)
const MAX_POINTS = 7; // MIN_GAP을 지키며 한 줄에 들어가는 수. 넘치면 최근 것만 보인다
const NOW_ROOM = 6; // 지금이 맨 끝일 때 마지막 점과 떨어뜨릴 자리(%)

const resolveLook = (status: SlotStatus): PointLook => {
  if (status === DOSE_STATUS.TAKEN) return 'taken';
  return status === 'UNVERIFIED' ? 'missed' : 'open';
};

const toAdhdDoses = ({ slots }: AdhdDetail, now: number): Dose[] =>
  slots.map(({ time, status }) => ({ at: slotToMs(startOfDay(now), time), look: resolveLook(status), text: SLOT_TEXT[status] }));

const toPainkillerDoses = ({ doses, nextDoseAt }: PainkillerDetail): Dose[] => {
  const taken = doses.map(({ at, isTooSoon }): Dose =>
    isTooSoon ? { at, look: 'tooSoon', text: '너무 일찍 먹음' } : { at, look: 'taken', text: SLOT_TEXT.TAKEN },
  );
  return nextDoseAt === null ? taken : [...taken, { at: nextDoseAt, look: 'open', text: '다음 약' }];
};

/** 시간 비율을 지키되 글자가 겹치면 오른쪽으로 밀고, 끝을 넘으면 다시 왼쪽으로 당긴다. */
const spread = (percents: number[], max: number) => {
  const pushed: number[] = [];
  for (const percent of percents) pushed.push(Math.max(percent, (pushed.at(-1) ?? -MIN_GAP) + MIN_GAP));
  return pushed.map((percent, i) => Math.min(percent, max - (pushed.length - 1 - i) * MIN_GAP));
};

/** 점을 밀었으면 '지금'도 같은 비율로 밀어야 앞뒤 순서가 맞는다. */
const resolveNowPercent = (doses: Dose[], percents: number[], now: number) => {
  const next = doses.findIndex((d) => d.at >= now);
  if (next === -1) return 100;
  if (doses[next].at === now) return percents[next];
  if (next === 0) return 0;
  const ratio = (now - doses[next - 1].at) / (doses[next].at - doses[next - 1].at);
  return percents[next - 1] + ratio * (percents[next] - percents[next - 1]);
};

/** 오늘 약을 시간 줄 위의 점으로 바꾼다. 그릴 약이 없으면 null이다. */
export const buildDoseTimeline = (detail: AdhdDetail | PainkillerDetail, now: number) => {
  const all = detail.kind === 'ADHD' ? toAdhdDoses(detail, now) : toPainkillerDoses(detail);
  const doses = all.slice(-MAX_POINTS);
  const last = doses.at(-1);
  if (!last) return null;

  const start = Math.min(doses[0].at, now);
  const span = Math.max(last.at, now) - start || 1; // 약이 지금 하나뿐이면 길이가 0이다
  const percents = spread(doses.map((d) => ((d.at - start) / span) * 100), now > last.at ? 100 - NOW_ROOM : 100);

  const points = doses.map(({ at, look, text }, i): TimelinePoint => ({
    id: i,
    time: fmtTime(at),
    look,
    text,
    percent: percents[i],
    segment: look === 'tooSoon' && i > 0 ? { left: percents[i - 1], width: percents[i] - percents[i - 1] } : null,
  }));
  return { points, nowPercent: resolveNowPercent(doses, percents, now) };
};
