import type { DoseLog } from '@/features/medication/model/types';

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
