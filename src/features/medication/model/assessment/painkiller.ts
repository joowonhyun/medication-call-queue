import type { DoseLog, PainkillerPatient } from '@/features/medication/model/types';
import type { AttentionLevel, PatientAssessment } from './types';
import { todayLogs } from './todayLogs';

/**
 * PRN(필요시 복용): 위험 방향이 ADHD와 반대다. 안 먹은 것은 정상이고,
 * 너무 자주(간격 미달)·너무 많이(한도 초과) 먹는 것이 문제다 (P5).
 */
export const assessPainkiller = (p: PainkillerPatient, logs: DoseLog[], now: number): PatientAssessment => {
  const today = todayLogs(logs, now);
  const taken = today.filter((l) => l.status === 'TAKEN').sort((a, b) => a.at - b.at);

  const intervalMs = p.minIntervalHours * 3_600_000;
  const doses = taken.map(({ at }, i) => {
    const sinceLast = i > 0 ? at - taken[i - 1].at : null;
    return { at, sinceLast, isTooSoon: sinceLast !== null && sinceLast < intervalMs };
  });
  const intervalViolations = doses.filter((d) => d.isTooSoon).length;

  const dosesToday = taken.length;
  const overMax = dosesToday > p.maxDailyDoses;
  const last = taken.at(-1) ?? null;
  const nextAllowedAt = last && now < last.at + intervalMs ? last.at + intervalMs : null;

  // 확인함(ACK)으로 큐에서 가라앉히고, 확인 이후 새 복용이 생기면 다시 올라온다 (D10).
  // '이후'는 시각이 아니라 기록 순서로 본다. 가상 시계는 멈춰 있어서 ACK와 그 다음 복용의
  // at 이 같은 값일 수 있고(둘 다 now), 그러면 시각 비교로는 순서를 알 수 없다.
  const lastAckIdx = today.findLastIndex((l) => l.status === 'ACK');
  const lastTakenIdx = today.findLastIndex((l) => l.status === 'TAKEN');
  const lastAck = lastAckIdx >= 0 ? today[lastAckIdx] : null;
  const acked = lastAckIdx > lastTakenIdx;

  // 전화를 안 받은 것도 같은 이유로 순서로 본다. 그 뒤에 또 먹었으면 새로 전화할 일이다.
  const lastUnreachedIdx = today.findLastIndex((l) => l.status === 'UNREACHED');
  const attemptedAt = lastUnreachedIdx > lastTakenIdx ? today[lastUnreachedIdx].at : null;

  let level: AttentionLevel = 'OK';
  let score = 0;
  if (overMax || intervalViolations > 0) {
    score = 100 + intervalViolations * 2 + (overMax ? 3 : 0); // 신체 위해 우선 (D11)
    level = acked ? 'WATCH' : 'URGENT';
  } else if (dosesToday === p.maxDailyDoses) {
    level = 'WATCH';
  }

  return {
    patientId: p.id,
    level,
    score,
    attempted: level === 'URGENT' && attemptedAt !== null,
    detail: {
      kind: 'PAINKILLER',
      doses,
      dosesToday,
      maxDailyDoses: p.maxDailyDoses,
      lastTakenAt: last?.at ?? null,
      nextAllowedAt,
      nextDoseAt: dosesToday < p.maxDailyDoses ? nextAllowedAt : null,
      intervalViolations,
      overMax,
      minIntervalHours: p.minIntervalHours,
      ackedAt: lastAck?.at ?? null,
      attemptedAt,
    },
  };
};
