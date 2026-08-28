import type { Patient } from './types';
import type { AttentionLevel, PatientAssessment, SlotStatus } from './assessment';

// 집계도 판정과 같은 규칙을 쓴다 — 화면마다 숫자가 어긋나지 않도록
// assessPatient의 결과만 입력으로 받는다 (원본 로그를 다시 해석하지 않는다).

export const SLOT_SERIES = ['TAKEN', 'SKIPPED', 'UNVERIFIED', 'DUE', 'UPCOMING'] as const;

export type SlotCounts = Record<SlotStatus, number>;

export interface SlotBar {
  time: string;
  counts: SlotCounts;
  total: number;
}

export interface TypeRow {
  type: Patient['type'];
  label: string;
  patients: number;
  urgent: number;
  watch: number;
  ok: number;
  done: number;
  rate: number | null; // 지난 도즈 중 처리된 비율. PRN은 정해진 도즈가 없어 null.
}

export interface DashboardStats {
  levels: Record<AttentionLevel, number>;
  handled: number; // 지난 도즈 중 복용·건너뜀으로 처리된 수
  passed: number; // 이미 지난 도즈 수 (예정 제외)
  rate: number; // handled / passed (지난 도즈가 없으면 1)
  bars: SlotBar[];
  rows: TypeRow[];
  prnDoses: number;
  prnViolations: number;
}

const emptyCounts = (): SlotCounts => ({ TAKEN: 0, SKIPPED: 0, UNVERIFIED: 0, DUE: 0, UPCOMING: 0 });

export function summarize(patients: Patient[], assessments: Map<string, PatientAssessment>): DashboardStats {
  const levels: Record<AttentionLevel, number> = { URGENT: 0, WATCH: 0, OK: 0, DONE: 0 };
  const bars = new Map<string, SlotCounts>();
  let handled = 0;
  let passed = 0;
  let prnDoses = 0;
  let prnViolations = 0;

  const rowOf = new Map<Patient['type'], TypeRow>([
    ['ADHD', { type: 'ADHD', label: 'ADHD (고정 스케줄)', patients: 0, urgent: 0, watch: 0, ok: 0, done: 0, rate: null }],
    ['PAINKILLER', { type: 'PAINKILLER', label: '진통제 (필요시 복용)', patients: 0, urgent: 0, watch: 0, ok: 0, done: 0, rate: null }],
  ]);
  const adhdDoses = { handled: 0, passed: 0 };

  for (const p of patients) {
    const a = assessments.get(p.id);
    if (!a) continue;

    levels[a.level] += 1;
    const row = rowOf.get(p.type)!;
    row.patients += 1;
    if (a.level === 'URGENT') row.urgent += 1;
    else if (a.level === 'WATCH') row.watch += 1;
    else if (a.level === 'OK') row.ok += 1;
    else row.done += 1;

    if (a.detail.kind === 'ADHD') {
      for (const slot of a.detail.slots) {
        const counts = bars.get(slot.time) ?? emptyCounts();
        counts[slot.status] += 1;
        bars.set(slot.time, counts);

        if (slot.status === 'UPCOMING') continue;
        passed += 1;
        adhdDoses.passed += 1;
        if (slot.status === 'TAKEN' || slot.status === 'SKIPPED') {
          handled += 1;
          adhdDoses.handled += 1;
        }
      }
    } else {
      prnDoses += a.detail.dosesToday;
      prnViolations += a.detail.intervalViolations + (a.detail.overMax ? 1 : 0);
    }
  }

  rowOf.get('ADHD')!.rate = adhdDoses.passed > 0 ? adhdDoses.handled / adhdDoses.passed : null;

  return {
    levels,
    handled,
    passed,
    rate: passed > 0 ? handled / passed : 1,
    bars: [...bars.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([time, counts]) => ({ time, counts, total: Object.values(counts).reduce((s, n) => s + n, 0) })),
    rows: [...rowOf.values()].filter((r) => r.patients > 0),
    prnDoses,
    prnViolations,
  };
}
