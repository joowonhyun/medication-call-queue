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

/** 담당 환자 명단. 20~40명 규모(기획 전제)라 기본 36명. */
export const generatePatients = (count = 36, seed = 20260828): Patient[] => {
  const rnd = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => {
    const name = SURNAMES[Math.floor(rnd() * SURNAMES.length)] + GIVEN[Math.floor(rnd() * GIVEN.length)];
    const base = { id: `pt-${i + 1}`, name, age: 40 + Math.floor(rnd() * 30) };
    if (rnd() < 0.6) {
      const slots = ADHD_SLOT_SETS[Math.floor(rnd() * ADHD_SLOT_SETS.length)];
      return { ...base, type: 'ADHD', medName: ADHD_MEDS[Math.floor(rnd() * ADHD_MEDS.length)], slots } satisfies AdhdPatient;
    }
    const rule = PRN_RULES[Math.floor(rnd() * PRN_RULES.length)];
    return { ...base, type: 'PAINKILLER', ...rule } satisfies PainkillerPatient;
  });
};
