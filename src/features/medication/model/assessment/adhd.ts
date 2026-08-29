import type { AdhdPatient, DoseLog } from '@/features/medication/model/types';
import { fmtTime, slotToMs, startOfDay } from '@/shared/clock/time';
import { GRACE_MS, type AttentionLevel, type PatientAssessment, type SlotView } from './types';
import { todayLogs } from './todayLogs';

/**
 * ADHD: 고정 스케줄 — 안 먹는 것·늦는 것이 위험이다 (P5).
 * 유예 안(DUE)은 알람이 일하는 시간이라 담당자의 개입 대상이 아니고,
 * 유예를 넘긴 무기록만 '확인 필요'로 올린다.
 */
export const assessAdhd = (p: AdhdPatient, logs: DoseLog[], now: number): PatientAssessment => {
  const ds = startOfDay(now);
  const today = todayLogs(logs, now);

  const slots: SlotView[] = p.slots.map((time) => {
    // 슬롯을 닫는 건 TAKEN/SKIPPED만이다. UNREACHED는 시도 기록일 뿐 항목을 유지한다 (D9).
    const log = today.find((l) => l.slotTime === time && (l.status === 'TAKEN' || l.status === 'SKIPPED'));
    if (log) return { time, status: log.status === 'TAKEN' ? 'TAKEN' : 'SKIPPED', log };

    const attempts = today.filter((l) => l.slotTime === time && l.status === 'UNREACHED');
    const attemptedAt = attempts.length > 0 ? Math.max(...attempts.map((l) => l.at)) : undefined;

    const slotMs = slotToMs(ds, time);
    if (now >= slotMs + GRACE_MS) return { time, status: 'UNVERIFIED', attemptedAt };
    if (now >= slotMs) return { time, status: 'DUE' };
    return { time, status: 'UPCOMING' };
  });

  const unverified = slots.filter((s) => s.status === 'UNVERIFIED');
  const unverifiedCount = unverified.length;
  const dueSlot = slots.find((s) => s.status === 'DUE')?.time ?? null;
  const unresolved = slots.some((s) => s.status === 'UPCOMING' || s.status === 'DUE');
  // '이미 시도함'은 URGENT 내부 서열에서만 의미가 있다 (D11) → 확인 필요 건이 없으면 false.
  const attempted = unverifiedCount > 0 && unverified.every((s) => s.attemptedAt !== undefined);

  let level: AttentionLevel = 'OK';
  const reasons: string[] = [];
  if (unverifiedCount > 0) {
    level = 'URGENT';
    reasons.push(`확인 필요 ${unverifiedCount}건`);
    const lastAttempt = unverified.reduce((max, s) => Math.max(max, s.attemptedAt ?? 0), 0);
    if (lastAttempt > 0) reasons.push(`연락 시도 ${fmtTime(lastAttempt)}`);
  } else if (dueSlot) {
    level = 'WATCH';
    reasons.push(`${dueSlot} 복용 시간`);
  } else if (!unresolved) {
    level = 'DONE';
  }

  return {
    patientId: p.id,
    level,
    score: unverifiedCount,
    attempted,
    reasons,
    detail: { kind: 'ADHD', slots, unverifiedCount, dueSlot },
  };
};
