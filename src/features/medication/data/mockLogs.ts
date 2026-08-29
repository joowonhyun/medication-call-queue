import type { DoseLog, PainkillerPatient, Patient } from '@/features/medication/model/types';
import { SKIP_REASONS } from '@/features/medication/model/types';
import { GRACE_MS } from '@/features/medication/model/assessment/types';
import { slotToMs, startOfDay } from '@/shared/clock/time';
import { applyDemoScenarios } from './demoScenarios';
import { mulberry32 } from './rng';

/**
 * 오늘의 복약 기록. 절대 날짜가 아니라 앵커(실행일 09:30) 상대 오프셋으로 만든다 —
 * 평가 시점·시간대와 무관하게 같은 화면이 나와야 하기 때문이다 (D7).
 */
export const generateLogs = (patients: Patient[], anchor: number, seed = 42): DoseLog[] => {
  const rnd = mulberry32(seed);
  const ds = startOfDay(anchor);
  const logs: DoseLog[] = [];
  let n = 0;
  const nextId = () => `log-${++n}`;
  const push = (l: Omit<DoseLog, 'id'>) => logs.push({ ...l, id: nextId() });

  for (const p of patients) {
    if (p.type === 'ADHD') {
      for (const time of p.slots) {
        const slotMs = slotToMs(ds, time);
        if (slotMs + GRACE_MS > anchor) continue; // DUE/UPCOMING 구간은 무기록으로 둔다
        const r = rnd();
        const source = rnd() < 0.8 ? 'PATIENT' : 'CAREGIVER';
        if (r < 0.65) {
          push({ patientId: p.id, status: 'TAKEN', at: slotMs + Math.floor(rnd() * 40) * 60_000, source, slotTime: time });
        } else if (r < 0.75) {
          push({
            patientId: p.id,
            status: 'SKIPPED',
            at: slotMs + 10 * 60_000,
            source,
            slotTime: time,
            skipReason: SKIP_REASONS[Math.floor(rnd() * SKIP_REASONS.length)],
          });
        } // else 무기록 → UNVERIFIED
      }
    } else {
      // 랜덤 0~2회, 06:00 이후 ~ 앵커 이전
      const count = Math.floor(rnd() * 3);
      let t = slotToMs(ds, '06:00');
      for (let i = 0; i < count && t < anchor; i++) {
        t += Math.floor((1.5 + rnd() * 2.5) * 3_600_000);
        if (t >= anchor) break;
        push({ patientId: p.id, status: 'TAKEN', at: t, source: 'PATIENT' });
      }
    }
  }

  const prnPatients = patients.filter((p): p is PainkillerPatient => p.type === 'PAINKILLER');
  applyDemoScenarios(logs, prnPatients, ds, nextId);
  return logs;
};
