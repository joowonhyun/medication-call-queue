import type { Patient, AdhdPatient, PainkillerPatient, DoseLog } from './types';
import { startOfDay, slotToMs, fmtTime } from '../../../shared/clock/clockStore';

export const GRACE_MS = 60 * 60_000; // 슬롯 후 60분까지 DUE(알람이 일하는 시간), 이후 UNVERIFIED (D8)

export type SlotStatus = 'TAKEN' | 'SKIPPED' | 'UNVERIFIED' | 'DUE' | 'UPCOMING';
export type AttentionLevel = 'URGENT' | 'WATCH' | 'OK' | 'DONE';

export interface SlotView {
  time: string;
  status: SlotStatus;
  log?: DoseLog;
  attemptedAt?: number; // 이 슬롯의 최신 UNREACHED 시각 (D9)
}

export interface AdhdDetail {
  kind: 'ADHD';
  slots: SlotView[];
  unverifiedCount: number;
  dueSlot: string | null;
}

export interface PainkillerDetail {
  kind: 'PAINKILLER';
  dosesToday: number;
  maxDailyDoses: number;
  lastTakenAt: number | null;
  nextAllowedAt: number | null; // null = 지금 복용 가능
  intervalViolations: number;
  overMax: boolean;
  ackedAt: number | null; // 최신 ACK 시각 (D10)
}

export interface PatientAssessment {
  patientId: string;
  level: AttentionLevel;
  score: number;
  attempted: boolean; // 이미 연락 시도함 → 정렬 침하 (D11)
  reasons: string[];
  detail: AdhdDetail | PainkillerDetail;
}

const DAY_MS = 86_400_000;

const todayLogs = (logs: DoseLog[], now: number) => {
  const ds = startOfDay(now);
  return logs.filter((l) => l.at >= ds && l.at < ds + DAY_MS);
};

// ADHD: 고정 스케줄 — 확인 필요·지연이 위험 (P5)
const assessAdhd = (p: AdhdPatient, logs: DoseLog[], now: number): PatientAssessment => {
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
    patientId: p.id, level, score: unverifiedCount, attempted, reasons,
    detail: { kind: 'ADHD', slots, unverifiedCount, dueSlot },
  };
}

// PRN: 필요시 복용 — 과다·간격 미달이 위험, 미복용은 정상 (P5)
const assessPainkiller = (p: PainkillerPatient, logs: DoseLog[], now: number): PatientAssessment => {
  const today = todayLogs(logs, now);
  const taken = today.filter((l) => l.status === 'TAKEN').sort((a, b) => a.at - b.at);

  const intervalMs = p.minIntervalHours * 3_600_000;
  let intervalViolations = 0;
  for (let i = 1; i < taken.length; i++) {
    if (taken[i].at - taken[i - 1].at < intervalMs) intervalViolations++;
  }

  const dosesToday = taken.length;
  const overMax = dosesToday > p.maxDailyDoses;
  const last = taken.at(-1) ?? null;
  const nextAllowedAt = last && now < last.at + intervalMs ? last.at + intervalMs : null;

  // 확인함(ACK)으로 큐에서 가라앉히고, 확인 이후 새 복용이 생기면 다시 올라온다 (D10).
  // '이후'는 시각이 아니라 기록 순서로 본다 — 가상 시계는 멈춰 있어서 ACK와 그 다음 복용의
  // at 이 같은 값일 수 있고(둘 다 now), 그러면 시각 비교로는 순서를 알 수 없다.
  const lastAckIdx = today.findLastIndex((l) => l.status === 'ACK');
  const lastTakenIdx = today.findLastIndex((l) => l.status === 'TAKEN');
  const lastAck = lastAckIdx >= 0 ? today[lastAckIdx] : null;
  const acked = lastAckIdx > lastTakenIdx;

  const reasons: string[] = [];
  let level: AttentionLevel = 'OK';
  let score = 0;
  if (overMax) reasons.push(`1일 한도 초과 (${dosesToday}/${p.maxDailyDoses}회)`);
  if (intervalViolations > 0) reasons.push(`복용 간격 미달 ${intervalViolations}건`);
  if (reasons.length > 0) {
    score = 100 + intervalViolations * 2 + (overMax ? 3 : 0); // 신체 위해 우선 (D11)
    if (acked) {
      level = 'WATCH';
      reasons.push(`확인함 ${fmtTime(lastAck!.at)}`);
    } else {
      level = 'URGENT';
    }
  } else if (dosesToday === p.maxDailyDoses) {
    level = 'WATCH';
    reasons.push(`오늘 한도 도달 (${dosesToday}/${p.maxDailyDoses}회)`);
  }

  return {
    patientId: p.id, level, score, attempted: false, reasons,
    detail: {
      kind: 'PAINKILLER', dosesToday, maxDailyDoses: p.maxDailyDoses,
      lastTakenAt: last?.at ?? null, nextAllowedAt, intervalViolations, overMax,
      ackedAt: lastAck?.at ?? null,
    },
  };
}

export const assessPatient = (p: Patient, logs: DoseLog[], now: number): PatientAssessment => {
  const mine = logs.filter((l) => l.patientId === p.id);
  return p.type === 'ADHD' ? assessAdhd(p, mine, now) : assessPainkiller(p, mine, now);
}

const LEVEL_ORDER: Record<AttentionLevel, number> = { URGENT: 0, WATCH: 1, OK: 2, DONE: 3 };

// level → 미시도 우선 → score 내림차순 (D11)
export const compareAssessments = (a: PatientAssessment, b: PatientAssessment) =>
  LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
  Number(a.attempted) - Number(b.attempted) ||
  b.score - a.score;
