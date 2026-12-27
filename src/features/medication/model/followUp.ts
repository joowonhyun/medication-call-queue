import type { AdhdPatient, DoseLog, Patient } from './types';
import { GRACE_MS } from '@/features/medication/model/assessment/types';
import { addDays, slotToMs, startOfDay, startOfNextDay } from '@/shared/clock/time';

/** 결과와 그 문구. 결과의 종류는 이 표에서만 정한다. */
export const FOLLOW_UP_TEXT = {
  SELF_TAKEN: '스스로 먹었습니다',
  SELF_SKIPPED: '스스로 건너뛰었습니다',
  NO_SELF_RECORD: '스스로 남긴 기록이 없습니다',
} as const;

export interface FollowUp {
  result: keyof typeof FOLLOW_UP_TEXT;
  contactAt: number;
  contactSlot: string; // 연락한 시각이 아니라 그 연락이 닫은 슬롯
  nextDay: number; // 다음 약이 있는 날의 0시
  nextSlot: string;
}

const graceEnd = (day: number, slot: string) => slotToMs(day, slot) + GRACE_MS;

/** 환자와 닿아서 슬롯을 닫은 기록. 유예 안은 알람이 일하는 시간이라 연락으로 치지 않는다 (P2). */
export const isContact = (l: DoseLog, now: number) =>
  l.source === 'CAREGIVER' &&
  (l.status === 'TAKEN' || l.status === 'SKIPPED') &&
  l.slotTime !== undefined &&
  l.at <= now &&
  l.at >= graceEnd(startOfDay(l.at), l.slotTime);

/** 닫은 슬롯의 바로 다음 약. 그날 마지막 슬롯이었으면 다음 날 첫 슬롯이다. */
const resolveNextDose = (p: AdhdPatient, contactAt: number, contactSlot: string) => {
  const later = p.slots.find((s) => s > contactSlot);
  return later ? { day: startOfDay(contactAt), slot: later } : { day: startOfNextDay(contactAt), slot: p.slots[0] };
};

/**
 * 가장 최근에 연락한 뒤, 그 다음 약을 환자가 스스로 챙겼는지 본다.
 * 연락 뒤에 일어난 일일 뿐 연락 덕분이라는 뜻은 아니다. 큐의 순서와 등급에도 쓰지 않는다.
 *
 * 아직 알 수 없으면 null이다. 다음 약의 유예가 끝나지 않았거나, 다음 약이 어제보다 오래돼
 * 그 날의 환자 기록을 갖고 있지 않은 경우다. 모르는 것을 '기록 없음'으로 단정하지 않는다.
 */
export const resolveFollowUp = (p: Patient, logs: DoseLog[], now: number): FollowUp | null => {
  if (p.type !== 'ADHD') return null;

  const mine = logs.filter((l) => l.patientId === p.id);
  const contact = mine.filter((l) => isContact(l, now)).reduce<DoseLog | null>((last, l) => (last && last.at > l.at ? last : l), null);
  if (!contact?.slotTime) return null;

  const next = resolveNextDose(p, contact.at, contact.slotTime);
  if (now < graceEnd(next.day, next.slot)) return null;
  if (next.day < addDays(startOfDay(now), -1)) return null;

  const own = mine.filter((l) => l.source === 'PATIENT' && l.slotTime === next.slot && startOfDay(l.at) === next.day);
  const found = { contactAt: contact.at, contactSlot: contact.slotTime, nextDay: next.day, nextSlot: next.slot };
  if (own.some((l) => l.status === 'TAKEN')) return { result: 'SELF_TAKEN', ...found };
  if (own.some((l) => l.status === 'SKIPPED')) return { result: 'SELF_SKIPPED', ...found };
  return { result: 'NO_SELF_RECORD', ...found };
};
