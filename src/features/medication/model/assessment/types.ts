import { DOSE_STATUS, type DoseLog } from '@/features/medication/model/types';

export const GRACE_MS = 60 * 60_000; // 슬롯 후 60분까지 DUE(알람이 일하는 시간), 이후 UNVERIFIED (D8)

/** 약 하나의 상태와 그 문구. 상태의 종류는 이 표에서만 정한다. 앞의 둘은 기록이 닫은 상태다. */
export const SLOT_TEXT = {
  [DOSE_STATUS.TAKEN]: '먹음',
  [DOSE_STATUS.SKIPPED]: '안 먹음',
  UNVERIFIED: '기록 없음',
  DUE: '먹을 시간',
  UPCOMING: '아직',
} as const;

export type SlotStatus = keyof typeof SLOT_TEXT;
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
  minIntervalHours: number;
  ackedAt: number | null; // 최신 ACK 시각 (D10)
  attemptedAt: number | null; // 마지막 복용 뒤에 걸었지만 안 받은 시각
}

export interface PatientAssessment {
  patientId: string;
  level: AttentionLevel;
  score: number;
  attempted: boolean; // 이미 연락 시도함 → 정렬 침하 (D11)
  detail: AdhdDetail | PainkillerDetail;
}
