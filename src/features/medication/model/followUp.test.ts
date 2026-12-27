// 서머타임 전환일(2026-03-08, 하루 23시간)을 넘는 경우까지 본다. import 전에 TZ를 바꿔야 적용된다.
process.env.TZ = 'America/New_York';

import { describe, it, expect } from 'vitest';
import { resolveFollowUp } from './followUp';
import type { AdhdPatient, DoseLog, PainkillerPatient } from './types';

const at = (day: number, time: string, month = 7) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(2026, month, day, h, m).getTime();
};

const patient: AdhdPatient = { id: 'a', name: '김가온', age: 62, medName: '아토목세틴', type: 'ADHD', slots: ['08:00', '19:00'] };

const log = (over: Partial<DoseLog>): DoseLog => ({
  id: `log-${over.at}`, patientId: 'a', status: 'TAKEN', at: 0, source: 'PATIENT', slotTime: '08:00', ...over,
});

// 27일 19:00 약을 유예가 끝난 21:00에 연락해서 닫았다. 다음 약은 28일 08:00이다.
const contact = log({ at: at(27, '21:00'), source: 'CAREGIVER', slotTime: '19:00', contactOutcome: 'TAKEN_ON_CALL' });
const now = at(28, '09:30');

describe('resolveFollowUp: 연락한 다음 약을 환자가 스스로 챙겼나', () => {
  it('환자가 직접 먹었다고 남기면 스스로 먹음', () => {
    expect(resolveFollowUp(patient, [contact, log({ at: at(28, '08:05') })], now)).toEqual({
      result: 'SELF_TAKEN', contactAt: contact.at, contactSlot: '19:00', nextDay: at(28, '00:00'), nextSlot: '08:00',
    });
  });

  it('환자가 직접 건너뛰었다고 남기면 스스로 건너뜀', () => {
    const logs = [contact, log({ at: at(28, '08:05'), status: 'SKIPPED' })];
    expect(resolveFollowUp(patient, logs, now)?.result).toBe('SELF_SKIPPED');
  });

  it('아무 기록이 없으면 스스로 남긴 기록 없음', () => {
    expect(resolveFollowUp(patient, [contact], now)?.result).toBe('NO_SELF_RECORD');
  });

  it('담당자가 유예 안에 대신 남긴 기록은 스스로 한 것으로 치지 않는다', () => {
    const logs = [contact, log({ at: at(28, '08:30'), source: 'CAREGIVER' })];
    expect(resolveFollowUp(patient, logs, now)?.result).toBe('NO_SELF_RECORD');
  });

  it('다음 약의 유예가 끝나기 전에는 판단하지 않는다', () => {
    expect(resolveFollowUp(patient, [contact], at(28, '08:59'))).toBeNull();
    expect(resolveFollowUp(patient, [contact], at(28, '09:00'))).not.toBeNull();
  });

  it('같은 날 다음 슬롯이 있으면 그것이 다음 약이다', () => {
    const morning = log({ at: at(28, '09:10'), source: 'CAREGIVER' });
    const evening = log({ at: at(28, '19:10'), slotTime: '19:00' });
    expect(resolveFollowUp(patient, [morning, evening], at(28, '20:00'))).toEqual({
      result: 'SELF_TAKEN', contactAt: morning.at, contactSlot: '08:00', nextDay: at(28, '00:00'), nextSlot: '19:00',
    });
  });

  it('가장 최근 연락만 본다. 새 연락의 다음 약이 아직이면 옛 결과를 대신 보여주지 않는다', () => {
    const recent = log({ at: at(28, '09:10'), source: 'CAREGIVER' });
    expect(resolveFollowUp(patient, [recent, contact], now)).toBeNull();
  });

  it('건너뜀으로 끝난 통화도 연락이다', () => {
    const skipped = { ...contact, status: 'SKIPPED', contactOutcome: undefined } as const;
    expect(resolveFollowUp(patient, [skipped], now)?.result).toBe('NO_SELF_RECORD');
  });

  it('연락이 아닌 것: 연락 안 됨, 환자 기록, 유예 안의 대리 기록, 아직 오지 않은 시각의 기록', () => {
    const notContacts = [
      { ...contact, status: 'UNREACHED' } as const,
      { ...contact, source: 'PATIENT' } as const,
      { ...contact, at: at(27, '19:30') },
      { ...contact, at: at(28, '21:00') },
    ];
    for (const l of notContacts) expect(resolveFollowUp(patient, [l], now)).toBeNull();
  });

  it('그제보다 오래된 연락은 다음 약의 기록을 갖고 있지 않으므로 없다고 단정하지 않는다', () => {
    expect(resolveFollowUp(patient, [contact], at(29, '09:30'))?.result).toBe('NO_SELF_RECORD'); // 다음 약이 어제
    expect(resolveFollowUp(patient, [contact], at(30, '09:30'))).toBeNull(); // 다음 약이 그제
  });

  it('서머타임 전환일에도 다음 날 첫 슬롯을 찾는다', () => {
    const before = log({ at: at(7, '21:00', 2), source: 'CAREGIVER', slotTime: '19:00' });
    const morning = log({ at: at(8, '08:10', 2) });
    expect(new Date(morning.at).getTimezoneOffset()).toBe(240); // 전환이 실제로 적용됐다
    expect(resolveFollowUp(patient, [before, morning], at(8, '09:30', 2))?.result).toBe('SELF_TAKEN');
  });

  it('다른 환자의 기록과 섞이지 않고, 진통제에는 다음 약이 없다', () => {
    const others = [contact, log({ at: at(28, '08:05'), patientId: 'b' })];
    expect(resolveFollowUp(patient, others, now)?.result).toBe('NO_SELF_RECORD');
    const prn: PainkillerPatient = { id: 'a', name: '이나래', age: 60, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4 };
    expect(resolveFollowUp(prn, [contact], now)).toBeNull();
  });
});
