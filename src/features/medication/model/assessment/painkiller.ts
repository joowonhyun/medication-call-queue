import type { DoseLog, PainkillerPatient } from '@/features/medication/model/types';
import { fmtTime } from '@/shared/clock/time';
import type { AttentionLevel, PatientAssessment } from './types';
import { todayLogs } from './todayLogs';

/**
 * PRN(필요시 복용): 위험 방향이 ADHD와 반대다 — 안 먹은 것은 정상이고,
 * 너무 자주(간격 미달)·너무 많이(한도 초과) 먹는 것이 문제다 (P5).
 */
export const assessPainkiller = (p: PainkillerPatient, logs: DoseLog[], now: number): PatientAssessment => {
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
    patientId: p.id,
    level,
    score,
    attempted: false,
    reasons,
    detail: {
      kind: 'PAINKILLER',
      dosesToday,
      maxDailyDoses: p.maxDailyDoses,
      lastTakenAt: last?.at ?? null,
      nextAllowedAt,
      intervalViolations,
      overMax,
      ackedAt: lastAck?.at ?? null,
    },
  };
};
