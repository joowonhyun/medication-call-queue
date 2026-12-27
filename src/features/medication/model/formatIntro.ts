import type { CallQueue } from './callQueue';
import { formatCallCard } from './formatCallCard';
import type { Patient } from './types';

/** 왜 전화하는지에 따라 나눈 세 무리. 이름의 모양과 아래 숫자의 모양이 같아야 서로 짝이 된다. */
const GROUP_TEXT = {
  danger: '약을 너무 자주 먹었어요',
  call: '약을 먹었는지 몰라요',
  none: '지금은 전화 안 해도 돼요',
} as const;

export type IntroLook = keyof typeof GROUP_TEXT;
const LOOKS = Object.keys(GROUP_TEXT) as IntroLook[];

/** 앱을 처음 연 사람에게 하는 말. 문제(다 걸 시간이 없다)와 앱이 하는 일(대신 골랐다)을 함께 말한다. */
export const formatIntro = (patients: Patient[], { waiting, now }: CallQueue) => {
  const lookById = new Map<string, IntroLook>(
    waiting.map((entry) => [entry.patient.id, formatCallCard(entry, now).isDanger ? 'danger' : 'call']),
  );
  // 급한 순서가 아니라 맡은 순서로 둔다. 급한 사람이 명단 여기저기에 섞여 있다는 것이 이 앱이 푸는 문제다.
  const names = patients.map(({ id, name }) => ({ id, name, look: lookById.get(id) ?? 'none' }));

  return {
    // '오늘'과 '전화할'이 다른 줄로 갈라지지 않게 줄바꿈 없는 공백으로 잇는다.
    title: `맡은 환자 ${patients.length}명 중 오늘\u00a0전화할 사람은 ${waiting.length}명`,
    guide: `${patients.length}명에게 모두 전화할 시간은 없어요. 약 기록을 대신 읽고 전화할 사람만 급한 순서로 골랐어요.`,
    names,
    groups: LOOKS.map((look) => ({
      look,
      count: names.filter((n) => n.look === look).length,
      text: GROUP_TEXT[look],
    })).filter((g) => g.count > 0),
  };
};
