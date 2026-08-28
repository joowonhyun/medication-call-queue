import type { Patient, AdhdPatient, PainkillerPatient, DoseLog } from '@/features/medication/model/types';
import { SKIP_REASONS } from '@/features/medication/model/types';
import { startOfDay, slotToMs } from '@/shared/clock/time';
import { GRACE_MS } from '@/features/medication/model/assessment';

// mulberry32 — 시드 고정 PRNG. Math.random 금지(재현성).
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// 모든 이름은 성+이름 조합으로 만든 가상 인물이다 (실데이터 금지).
const SURNAMES = ['김', '이', '박', '최', '정', '조', '윤', '장', '한'];
const GIVEN = ['가온', '나래', '다솜', '라온', '마루', '바다', '새봄', '시안', '아람', '자윤', '초원', '하늘'];

const ADHD_SLOT_SETS = [['08:00'], ['08:00', '19:00'], ['08:00', '12:00', '19:00']];
const ADHD_MEDS = ['메틸페니데이트 서방정', '아토목세틴'];
const PRN_RULES = [
  { medName: '아세트아미노펜', minIntervalHours: 4, maxDailyDoses: 6 },
  { medName: '이부프로펜', minIntervalHours: 6, maxDailyDoses: 4 },
  { medName: '트라마돌', minIntervalHours: 6, maxDailyDoses: 2 },
];

export const generatePatients = (count = 36, seed = 20260828): Patient[] => {
  const rnd = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => {
    const name = SURNAMES[Math.floor(rnd() * SURNAMES.length)] + GIVEN[Math.floor(rnd() * GIVEN.length)];
    const base = { id: `pt-${i + 1}`, name, age: 40 + Math.floor(rnd() * 30) };
    if (rnd() < 0.6) {
      const slots = ADHD_SLOT_SETS[Math.floor(rnd() * ADHD_SLOT_SETS.length)];
      return { ...base, type: 'ADHD', medName: ADHD_MEDS[Math.floor(rnd() * ADHD_MEDS.length)], slots } satisfies AdhdPatient;
    }
    const rule = PRN_RULES[Math.floor(rnd() * PRN_RULES.length)];
    return { ...base, type: 'PAINKILLER', ...rule } satisfies PainkillerPatient;
  });
}

export const generateLogs = (patients: Patient[], anchor: number, seed = 42): DoseLog[] => {
  const rnd = mulberry32(seed);
  const ds = startOfDay(anchor);
  const logs: DoseLog[] = [];
  let n = 0;
  const push = (l: Omit<DoseLog, 'id'>) => logs.push({ ...l, id: `log-${++n}` });

  const prnPatients = patients.filter((p): p is PainkillerPatient => p.type === 'PAINKILLER');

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
          push({ patientId: p.id, status: 'SKIPPED', at: slotMs + 10 * 60_000, source, slotTime: time, skipReason: SKIP_REASONS[Math.floor(rnd() * SKIP_REASONS.length)] });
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

  // 시나리오 보장 (데모 필수 케이스, 시드와 무관하게 존재해야 한다)
  const clear = (id: string) => {
    for (let i = logs.length - 1; i >= 0; i--) if (logs[i].patientId === id) logs.splice(i, 1);
  };
  if (prnPatients[0]) { // 간격 미달: 06:00 + 08:00 (간격 2h)
    clear(prnPatients[0].id);
    push({ patientId: prnPatients[0].id, status: 'TAKEN', at: slotToMs(ds, '06:00'), source: 'PATIENT' });
    push({ patientId: prnPatients[0].id, status: 'TAKEN', at: slotToMs(ds, '08:00'), source: 'PATIENT' });
  }
  if (prnPatients[1]) { // 한도 초과: 3회 (트라마돌 max 2 가정과 무관하게 count로 검증됨)
    clear(prnPatients[1].id);
    push({ patientId: prnPatients[1].id, status: 'TAKEN', at: slotToMs(ds, '06:00'), source: 'PATIENT' });
    push({ patientId: prnPatients[1].id, status: 'TAKEN', at: slotToMs(ds, '07:30'), source: 'PATIENT' });
    push({ patientId: prnPatients[1].id, status: 'TAKEN', at: slotToMs(ds, '09:00'), source: 'CAREGIVER' });
  }
  return logs;
}
