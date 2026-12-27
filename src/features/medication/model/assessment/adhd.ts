import { DOSE_STATUS, type AdhdPatient, type DoseLog } from '@/features/medication/model/types';
import { slotToMs, startOfDay } from '@/shared/clock/time';
import { GRACE_MS, type AttentionLevel, type PatientAssessment, type SlotStatus, type SlotView } from './types';
import { todayLogs } from './todayLogs';

/** 아직 닫히지 않은 약의 상태. 유예가 끝나야 '기록 없음'이 된다. */
const resolveOpenStatus = (slotMs: number, now: number): SlotStatus => {
  if (now >= slotMs + GRACE_MS) return 'UNVERIFIED';
  if (now >= slotMs) return 'DUE';
  return 'UPCOMING';
};

/**
 * ADHD(고정 스케줄)는 안 먹는 것·늦는 것이 위험이다 (P5).
 * 유예 안(DUE)은 알람이 일하는 시간이라 담당자의 개입 대상이 아니고,
 * 유예를 넘긴 무기록만 '확인 필요'로 올린다.
 */
export const assessAdhd = (p: AdhdPatient, logs: DoseLog[], now: number): PatientAssessment => {
  const ds = startOfDay(now);
  const today = todayLogs(logs, now);

  const slots: SlotView[] = p.slots.map((time) => {
    // 슬롯을 닫는 건 TAKEN/SKIPPED만이다. UNREACHED는 시도 기록일 뿐 항목을 유지한다 (D9).
    const log = today.find((l) => l.slotTime === time && (l.status === 'TAKEN' || l.status === 'SKIPPED'));
    if (log) return { time, status: log.status === 'TAKEN' ? DOSE_STATUS.TAKEN : DOSE_STATUS.SKIPPED, log };

    const attempts = today.filter((l) => l.slotTime === time && l.status === 'UNREACHED');
    const attemptedAt = attempts.length > 0 ? Math.max(...attempts.map((l) => l.at)) : undefined;
    return { time, status: resolveOpenStatus(slotToMs(ds, time), now), attemptedAt };
  });

  const unverified = slots.filter((s) => s.status === 'UNVERIFIED');
  const unverifiedCount = unverified.length;
  const dueSlot = slots.find((s) => s.status === 'DUE')?.time ?? null;
  const unresolved = slots.some((s) => s.status === 'UPCOMING' || s.status === 'DUE');
  // '이미 시도함'은 URGENT 내부 서열에서만 의미가 있다 (D11) → 확인 필요 건이 없으면 false.
  const attempted = unverifiedCount > 0 && unverified.every((s) => s.attemptedAt !== undefined);

  let level: AttentionLevel = 'OK';
  if (unverifiedCount > 0) {
    level = 'URGENT';
  } else if (dueSlot) {
    level = 'WATCH';
  } else if (!unresolved) {
    level = 'DONE';
  }

  return {
    patientId: p.id,
    level,
    score: unverifiedCount,
    attempted,
    detail: { kind: 'ADHD', slots, unverifiedCount, dueSlot },
  };
};
