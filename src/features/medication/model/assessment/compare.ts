import type { AttentionLevel, PatientAssessment } from './types';

const LEVEL_ORDER: Record<AttentionLevel, number> = { URGENT: 0, WATCH: 1, OK: 2, DONE: 3 };

/**
 * 큐의 서열: level → 아직 연락하지 않은 쪽 먼저 → score 내림차순 (D11).
 * score에는 PRN 위반이 +100으로 들어가 있어, 같은 URGENT 안에서
 * 신체 위해 가능성(진통제)이 치료 공백(ADHD)보다 위로 온다.
 */
export const compareAssessments = (a: PatientAssessment, b: PatientAssessment) =>
  LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
  Number(a.attempted) - Number(b.attempted) ||
  b.score - a.score;
