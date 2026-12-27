import { DOSE_STATUS, SKIP_REASONS, type DoseLog, type PainkillerPatient, type Patient } from '@/features/medication/model/types';
import { GRACE_MS } from '@/features/medication/model/assessment/types';
import { addDays, diffDays, slotToMs, startOfDay } from '@/shared/clock/time';
import { applyDemoScenarios, type DraftLog } from './demoScenarios';
import { keyedRandom } from './rng';

const MINUTE = 60_000;

// 첫 화면에 조치 필요 6명과 '연락한 다음 약'의 세 결과가 모두 나오는 시드. demoData.test.ts가 고정한다.
const DEMO_SEED = 2143;

/** 하루치 기록. 난수 열쇠(dayKey)가 같으면 몇 시에 보든 이미 지난 도즈의 기록이 같다. */
const generateDay = (patients: Patient[], day: number, now: number, dayKey: string): DraftLog[] => {
  const logs: DraftLog[] = [];
  const push = (l: DraftLog) => logs.push(l);

  for (const p of patients) {
    if (p.type === 'ADHD') {
      for (const time of p.slots) {
        const slotMs = slotToMs(day, time);
        if (slotMs + GRACE_MS > now) continue; // DUE/UPCOMING 구간은 무기록으로 둔다
        const rnd = keyedRandom(`${dayKey}|${p.id}|${time}`);
        const r = rnd();
        const source = rnd() < 0.8 ? 'PATIENT' : 'CAREGIVER';
        // 환자는 알람에 응답해 유예 안에 남기고, 담당자는 유예가 끝난 뒤 연락해서 남긴다 (P2).
        const at = source === 'PATIENT' ? slotMs + Math.floor(rnd() * 40) * MINUTE : slotMs + GRACE_MS + Math.floor(rnd() * 30) * MINUTE;
        if (r < 0.65) {
          const contactOutcome = rnd() < 0.5 ? 'TAKEN_ON_CALL' : 'ALREADY_TAKEN';
          push({ patientId: p.id, status: DOSE_STATUS.TAKEN, at, source, slotTime: time, ...(source === 'CAREGIVER' && { contactOutcome }) });
        } else if (r < 0.75) {
          push({
            patientId: p.id,
            status: DOSE_STATUS.SKIPPED,
            at,
            source,
            slotTime: time,
            skipReason: SKIP_REASONS[Math.floor(rnd() * SKIP_REASONS.length)],
          });
        } // else 무기록 → UNVERIFIED
      }
    } else {
      // 랜덤 0~2회, 06:00 이후 ~ 지금 이전
      const rnd = keyedRandom(`${dayKey}|${p.id}`);
      const count = Math.floor(rnd() * 3);
      let t = slotToMs(day, '06:00');
      for (let i = 0; i < count; i++) {
        t += Math.floor((1.5 + rnd() * 2.5) * 3_600_000);
        push({ patientId: p.id, status: DOSE_STATUS.TAKEN, at: t, source: 'PATIENT' });
      }
    }
  }

  applyDemoScenarios(logs, patients.filter((p): p is PainkillerPatient => p.type === 'PAINKILLER'), day);
  return logs;
};

/**
 * 어제와 오늘의 복약 기록. 어제 것은 '연락한 다음 약'을 보는 데만 쓰므로 정해진 약 시각이 있는 ADHD만 만든다.
 *
 * 난수 열쇠는 날짜가 아니라 앱을 연 날(base)과의 거리다. 언제 열어도 첫 화면이 같고(D7),
 * 가상 시간을 옮겨도 이미 본 기록이 바뀌지 않는다.
 */
export const generateLogs = (patients: Patient[], now: number, base: number, seed = DEMO_SEED): DoseLog[] => {
  const today = startOfDay(now);
  const yesterday = addDays(today, -1);
  const scheduled = patients.filter((p) => p.type === 'ADHD');
  const dayLogs = (targets: Patient[], day: number) => {
    const offset = diffDays(day, base);
    return generateDay(targets, day, now, `${seed}|${offset}`)
      .filter((l) => l.at <= now) // 아직 오지 않은 시각의 기록은 만들지 않는다
      .map((l) => ({ ...l, id: `log-${offset}-${l.patientId}-${l.slotTime ?? l.at - day}` }));
  };
  return [...dayLogs(scheduled, yesterday), ...dayLogs(patients, today)];
};
