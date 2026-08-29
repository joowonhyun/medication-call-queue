import type { DoseLog, Patient } from '@/features/medication/model/types';
import { assessAdhd } from './adhd';
import { assessPainkiller } from './painkiller';
import type { PatientAssessment } from './types';

/** 판정의 유일한 입구. 유형에 따라 규칙 자체가 갈린다 (P5). */
export const assessPatient = (p: Patient, logs: DoseLog[], now: number): PatientAssessment => {
  const mine = logs.filter((l) => l.patientId === p.id);
  return p.type === 'ADHD' ? assessAdhd(p, mine, now) : assessPainkiller(p, mine, now);
};

export { compareAssessments } from './compare';
export { GRACE_MS } from './types';
export type {
  AdhdDetail,
  AttentionLevel,
  PainkillerDetail,
  PatientAssessment,
  SlotStatus,
  SlotView,
} from './types';
