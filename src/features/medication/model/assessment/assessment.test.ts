import { describe, it, expect } from 'vitest';
import { assessPatient } from './assessPatient';
import { compareAssessments } from './compare';
import { GRACE_MS, type PatientAssessment } from './types';
import type { AdhdPatient, PainkillerPatient, DoseLog } from '@/features/medication/model/types';
import { makeAnchor } from '@/features/medication/store/clockStore';
import { startOfDay, slotToMs } from '@/shared/clock/time';

const anchor = makeAnchor(new Date(2026, 7, 28)); // 로컬 08-28 09:30 고정
const ds = startOfDay(anchor);

const adhd = (slots: string[]): AdhdPatient =>
  ({ id: 'p1', name: '김가온', age: 62, medName: '메틸페니데이트 서방정', type: 'ADHD', slots });

const prn = (minIntervalHours = 6, maxDailyDoses = 4): PainkillerPatient =>
  ({ id: 'p2', name: '이나래', age: 55, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours, maxDailyDoses });

// detail은 판별 유니온이다. 테스트에서도 any로 뭉개지 않고 kind로 좁힌다.
const adhdDetail = (a: PatientAssessment) => {
  if (a.detail.kind !== 'ADHD') throw new Error('ADHD 판정이 아니다');
  return a.detail;
};

const prnDetail = (a: PatientAssessment) => {
  if (a.detail.kind !== 'PAINKILLER') throw new Error('진통제 판정이 아니다');
  return a.detail;
};

const taken = (patientId: string, at: number, slotTime?: string): DoseLog =>
  ({ id: `l${at}`, patientId, status: 'TAKEN', at, source: 'PATIENT', slotTime });

const unreached = (patientId: string, at: number, slotTime: string): DoseLog =>
  ({ id: `u${at}`, patientId, status: 'UNREACHED', at, source: 'CAREGIVER', slotTime });

const ack = (patientId: string, at: number): DoseLog =>
  ({ id: `a${at}`, patientId, status: 'ACK', at, source: 'CAREGIVER' });

describe('ADHD 판정', () => {
  it('유예(60분) 지난 무기록 슬롯은 UNVERIFIED → URGENT', () => {
    const a = assessPatient(adhd(['08:00']), [], anchor); // 09:30 > 09:00
    expect(a.level).toBe('URGENT');
    expect(adhdDetail(a).slots[0].status).toBe('UNVERIFIED');
  });

  it('슬롯 후 60분 이내면 DUE → WATCH (확인 필요로 세지 않는다)', () => {
    const now = slotToMs(ds, '08:00') + GRACE_MS - 60_000; // 08:59
    const a = assessPatient(adhd(['08:00']), [], now);
    expect(a.level).toBe('WATCH');
  });

  it('SKIPPED는 처리된 것. 확인 필요 아님', () => {
    const log: DoseLog = { id: 'l1', patientId: 'p1', status: 'SKIPPED', at: slotToMs(ds, '08:10'), source: 'CAREGIVER', slotTime: '08:00', skipReason: '외출 중' };
    const a = assessPatient(adhd(['08:00']), [log], anchor);
    expect(a.level).not.toBe('URGENT');
  });

  it('UNREACHED는 항목을 닫지 않고(URGENT 유지) 시도 시각만 남기며, 미시도 URGENT보다 아래로 정렬된다 (D9/D11)', () => {
    const tried = assessPatient(adhd(['08:00']), [unreached('p1', slotToMs(ds, '09:10'), '08:00')], anchor);
    expect(tried.level).toBe('URGENT');
    expect(adhdDetail(tried).slots[0].status).toBe('UNVERIFIED');
    expect(adhdDetail(tried).slots[0].attemptedAt).toBe(slotToMs(ds, '09:10'));
    expect(tried.attempted).toBe(true);
    expect(tried.reasons).toContain('연락 시도 09:10');

    const untried = assessPatient(adhd(['08:00']), [], anchor);
    expect(untried.attempted).toBe(false);
    expect([tried, untried].sort(compareAssessments)[0]).toBe(untried);
  });

  it('모든 슬롯 처리 완료 → DONE, 미래 슬롯 존재 → OK', () => {
    expect(assessPatient(adhd(['08:00']), [taken('p1', slotToMs(ds, '08:05'), '08:00')], anchor).level).toBe('DONE');
    expect(assessPatient(adhd(['08:00', '19:00']), [taken('p1', slotToMs(ds, '08:05'), '08:00')], anchor).level).toBe('OK');
  });
});

describe('PRN(진통제) 판정', () => {
  it('안 먹은 것(0회)은 문제가 아니다 → OK', () => {
    expect(assessPatient(prn(), [], anchor).level).toBe('OK');
  });

  it('간격 미달 복용 → URGENT', () => {
    const logs = [taken('p2', slotToMs(ds, '06:00')), taken('p2', slotToMs(ds, '08:00'))]; // 2h < 6h
    const a = assessPatient(prn(6, 4), logs, anchor);
    expect(a.level).toBe('URGENT');
    expect(prnDetail(a).intervalViolations).toBe(1);
  });

  it('한도 도달 → WATCH, 한도 초과 → URGENT', () => {
    const two = [taken('p2', slotToMs(ds, '01:00')), taken('p2', slotToMs(ds, '08:00'))];
    expect(assessPatient(prn(6, 2), two, anchor).level).toBe('WATCH');
    const three = [...two, taken('p2', slotToMs(ds, '09:00'))];
    expect(assessPatient(prn(6, 2), three, anchor).level).toBe('URGENT');
  });

  it('위반은 ACK로 WATCH로 내려가고, ACK 이후 새 복용이 생기면 다시 URGENT (D10)', () => {
    const violation = [taken('p2', slotToMs(ds, '06:00')), taken('p2', slotToMs(ds, '08:00'))]; // 2h < 6h
    expect(assessPatient(prn(6, 4), violation, anchor).level).toBe('URGENT');

    const acked = assessPatient(prn(6, 4), [...violation, ack('p2', slotToMs(ds, '09:00'))], anchor);
    expect(acked.level).toBe('WATCH');
    expect(acked.reasons).toContain('확인함 09:00');
    expect(prnDetail(acked).ackedAt).toBe(slotToMs(ds, '09:00'));

    const again = assessPatient(prn(6, 4), [...violation, ack('p2', slotToMs(ds, '09:00')), taken('p2', slotToMs(ds, '09:20'))], anchor);
    expect(again.level).toBe('URGENT');
  });

  it('가상 시계가 멈춰 ACK와 새 복용의 at이 같아도 기록 순서로 판정한다 (D10)', () => {
    const t = slotToMs(ds, '09:20');
    const violation = [taken('p2', slotToMs(ds, '06:00')), taken('p2', slotToMs(ds, '08:00'))]; // 2h < 6h
    // ACK → 새 복용 (같은 시각): 다시 URGENT
    expect(assessPatient(prn(6, 4), [...violation, ack('p2', t), { ...taken('p2', t), id: 'later' }], anchor).level).toBe('URGENT');
    // 복용 → ACK (같은 시각): WATCH로 닫힌다
    expect(assessPatient(prn(6, 4), [...violation, { ...taken('p2', t), id: 'earlier' }, ack('p2', t)], anchor).level).toBe('WATCH');
  });

  it('날짜 경계: 어제 로그는 오늘 카운트에서 제외', () => {
    const a = assessPatient(prn(), [taken('p2', ds - 3_600_000)], anchor); // 어제 23:00
    expect(prnDetail(a).dosesToday).toBe(0);
  });

  it('nextAllowedAt: 마지막 복용 + 간격', () => {
    const last = slotToMs(ds, '08:00');
    const a = assessPatient(prn(6, 4), [taken('p2', last)], anchor);
    expect(prnDetail(a).nextAllowedAt).toBe(last + 6 * 3_600_000);
  });
});

describe('정렬', () => {
  it('URGENT > WATCH > OK > DONE, 동급이면 score 내림차순', () => {
    const u = assessPatient(adhd(['08:00']), [], anchor);
    const d = assessPatient(adhd(['08:00']), [taken('p1', slotToMs(ds, '08:05'), '08:00')], anchor);
    expect([d, u].sort(compareAssessments)[0]).toBe(u);
  });

  it('URGENT 안에서는 PRN(신체 위해)이 ADHD 확인 필요 3건보다 위다 (D11)', () => {
    const prnUrgent = assessPatient(prn(6, 4), [taken('p2', slotToMs(ds, '06:00')), taken('p2', slotToMs(ds, '08:00'))], anchor);
    const adhdUrgent = assessPatient(adhd(['06:00', '07:00', '08:00']), [], anchor);
    expect(prnUrgent.level).toBe('URGENT');
    expect(adhdUrgent.level).toBe('URGENT');
    expect(adhdUrgent.score).toBe(3);
    expect([adhdUrgent, prnUrgent].sort(compareAssessments)[0]).toBe(prnUrgent);
  });
});
