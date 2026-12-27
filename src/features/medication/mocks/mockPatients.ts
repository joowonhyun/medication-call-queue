import type { AdhdPatient, PainkillerPatient, Patient } from '@/features/medication/model/types';
import { mulberry32 } from './rng';

// 모든 이름은 성+이름 조합으로 만든 가상 인물이다 (실데이터 금지).
const SURNAMES = ['김', '이', '박', '최', '정', '조', '윤', '장', '한'];
const GIVEN = ['가온', '나래', '다솜', '라온', '마루', '바다', '새봄', '시안', '아람', '자윤', '초원', '하늘'];

const ADHD_SLOT_SETS = [['08:00'], ['08:00', '19:00'], ['08:00', '12:00', '19:00']];
const ADHD_MEDS = ['메틸페니데이트 서방정', '아토목세틴'];
const PRN_RULES = [
  { medName: '아세트아미노펜', minIntervalHours: 4, maxDailyDoses: 6 },
  { medName: '이부프로펜', minIntervalHours: 6, maxDailyDoses: 4 },
  { medName: '트라마돌', minIntervalHours: 6, maxDailyDoses: 2 },
];

const NAMES = SURNAMES.flatMap((surname) => GIVEN.map((given) => surname + given));

/** 담당 환자 명단. 20~40명 규모(기획 전제)라 기본 36명. 이름이 겹치지 않으려면 조합 수(108명)를 넘길 수 없다. */
export const generatePatients = (count = 36, seed = 20260828): Patient[] => {
  const rnd = mulberry32(seed);
  const used = new Set<string>();

  // 이미 쓴 이름이면 다시 뽑지 않고 옆 이름을 쓴다. 뽑는 횟수가 달라지면 나이와 약까지 전부 바뀐다.
  const pickName = () => {
    let i = Math.floor(rnd() * SURNAMES.length) * GIVEN.length + Math.floor(rnd() * GIVEN.length);
    while (used.has(NAMES[i])) i = (i + 1) % NAMES.length;
    used.add(NAMES[i]);
    return NAMES[i];
  };

  return Array.from({ length: count }, (_, i) => {
    const name = pickName();
    const base = { id: `pt-${i + 1}`, name, age: 40 + Math.floor(rnd() * 30) };
    if (rnd() < 0.6) {
      const slots = ADHD_SLOT_SETS[Math.floor(rnd() * ADHD_SLOT_SETS.length)];
      return { ...base, type: 'ADHD', medName: ADHD_MEDS[Math.floor(rnd() * ADHD_MEDS.length)], slots } satisfies AdhdPatient;
    }
    const rule = PRN_RULES[Math.floor(rnd() * PRN_RULES.length)];
    return { ...base, type: 'PAINKILLER', ...rule } satisfies PainkillerPatient;
  });
};
