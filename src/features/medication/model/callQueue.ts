import type { DoseLog, Patient } from './types';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { compareAssessments } from '@/features/medication/model/assessment/compare';
import type { PatientAssessment } from '@/features/medication/model/assessment/types';
import { isContact, resolveFollowUp, type FollowUp } from './followUp';
import { startOfDay } from '@/shared/clock/time';
import { isUiLog } from '@/shared/utils/id';

export interface CallEntry {
  patient: Patient;
  assessment: PatientAssessment;
  followUp: FollowUp | null;
}

export interface CallQueue {
  now: number;
  waiting: CallEntry[]; // 지금 전화할 사람. 급한 순서
  retry: CallEntry[]; // 걸었지만 안 받은 사람
  rest: CallEntry[]; // 전화 안 해도 되는 사람
  handledCount: number; // 오늘 이 화면에서 통화를 마친 사람 수
}

/** 화면에 크게 보여 줄 사람. isPinned는 목록에서 직접 골랐다는 뜻이고, 아니면 방금 기록한 사람이다. */
export interface Focus {
  id: string;
  at: number; // 고른 시점의 가상 시각. 시간을 옮기면 급한 순서가 달라지므로 버린다
  isPinned: boolean;
}

const isUrgent = (e: CallEntry) => e.assessment.level === 'URGENT';

/** 저장하지 않고 매번 만든다. (환자, 기록, 현재 시각)의 파생값이라 저장하면 시간이 흘러 낡는다. */
export const buildCallQueue = (patients: Patient[], logs: DoseLog[], now: number): CallQueue => {
  const entries = patients
    .map((patient) => ({
      patient,
      assessment: assessPatient(patient, logs, now),
      followUp: resolveFollowUp(patient, logs, now),
    }))
    .sort((a, b) => compareAssessments(a.assessment, b.assessment));

  const closedByCall = new Set(
    logs
      .filter((l) => isUiLog(l.id) && startOfDay(l.at) === startOfDay(now) && (l.status === 'ACK' || isContact(l, now)))
      .map((l) => l.patientId),
  );
  const rest = entries.filter((e) => !isUrgent(e));

  return {
    now,
    waiting: entries.filter((e) => isUrgent(e) && !e.assessment.attempted),
    retry: entries.filter((e) => isUrgent(e) && e.assessment.attempted),
    rest,
    handledCount: rest.filter((e) => closedByCall.has(e.patient.id)).length,
  };
};

/** 직접 고른 사람 → 방금 기록했는데 아직 물을 것이 남은 사람 → 가장 급한 사람. */
export const resolveCurrent = ({ now, waiting, retry, rest }: CallQueue, focus: Focus | null): CallEntry | null => {
  if (focus?.at === now) {
    const candidates = focus.isPinned ? [...waiting, ...retry, ...rest] : waiting;
    const found = candidates.find((e) => e.patient.id === focus.id);
    if (found) return found;
  }
  return waiting[0] ?? null;
};
