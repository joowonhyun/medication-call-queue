import { describe, it, expect } from 'vitest';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { makeAnchor } from '@/features/medication/stores/clockStore';
import { slotToMs, startOfDay } from '@/shared/clock/time';
import { buildCallStep, type CallStep } from './callSteps';
import { formatCallCard } from './formatCallCard';
import type { AdhdPatient, DoseLog, PainkillerPatient, Patient } from './types';

const now = makeAnchor(new Date(2026, 7, 28)); // 09:30
const at = (hhmm: string) => slotToMs(startOfDay(now), hhmm);

const adhd = (slots: string[]): AdhdPatient => ({ id: 'a', name: '김가온', age: 62, medName: '아토목세틴', type: 'ADHD', slots });
const prn: PainkillerPatient = {
  id: 'p', name: '이나래', age: 55, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4,
};
const taken = (hhmm: string): DoseLog => ({ id: `log-${hhmm}`, patientId: 'p', status: 'TAKEN', at: at(hhmm), source: 'PATIENT' });
const missedCall = (over: Partial<DoseLog>): DoseLog => ({ id: 'ui-log-1', patientId: 'a', status: 'UNREACHED', at: at('09:10'), source: 'CAREGIVER', ...over });

const stepOf = (p: Patient, logs: DoseLog[] = [], time = now) => buildCallStep(assessPatient(p, logs, time));
const labels = (step: CallStep | null) => step?.actions.map((a) => a.label);
const entryOf = (step: CallStep | null, label: string) => {
  const action = step?.actions.find((a) => a.label === label);
  return action && 'entry' in action ? action.entry : undefined;
};
const nextOf = (step: CallStep | null, label: string) => {
  const action = step?.actions.find((a) => a.label === label);
  return action && 'next' in action ? action.next : null;
};
const textOf = (p: Patient, logs: DoseLog[] = [], time = now) =>
  formatCallCard({ patient: p, assessment: assessPatient(p, logs, time), followUp: null }, time);

describe('ADHD에게 묻는 것', () => {
  it('기록이 없는 약은 통화 결과 네 가지를 묻는다 (D9)', () => {
    expect(labels(stepOf(adhd(['08:00'])))).toEqual(['전화받고 먹었어요', '이미 먹었대요', '이번엔 안 먹는대요', '안 받아요']);
  });

  it.each([
    ['전화받고 먹었어요', { status: 'TAKEN', slotTime: '08:00', contactOutcome: 'TAKEN_ON_CALL' }],
    ['이미 먹었대요', { status: 'TAKEN', slotTime: '08:00', contactOutcome: 'ALREADY_TAKEN' }],
    ['안 받아요', { status: 'UNREACHED', slotTime: '08:00' }],
  ])('%s는 한 번에 기록된다', (label, entry) => {
    expect(entryOf(stepOf(adhd(['08:00'])), label)).toEqual(entry);
  });

  it('안 먹는다고 하면 이유를 고른 뒤에 기록된다', () => {
    const reasons = nextOf(stepOf(adhd(['08:00'])), '이번엔 안 먹는대요');
    expect(entryOf(reasons, '외출 중')).toEqual({ status: 'SKIPPED', slotTime: '08:00', skipReason: '외출 중' });
  });

  it('먹을 시간 안에는 전화 결과를 묻지 않고, 연락 결과도 남기지 않는다 (P2)', () => {
    const step = stepOf(adhd(['09:00']));
    expect(labels(step)).toEqual(['먹었대요', '이번엔 안 먹는대요']);
    expect(entryOf(step, '먹었대요')).toEqual({ status: 'TAKEN', slotTime: '09:00' });
  });

  it('놓친 약이 둘이면 하나씩 묻고, 안 받았던 약은 뒤로 미룬다', () => {
    const p = adhd(['06:00', '08:00']);
    expect(entryOf(stepOf(p), '이미 먹었대요')?.slotTime).toBe('06:00');
    expect(entryOf(stepOf(p, [missedCall({ slotTime: '06:00' })]), '이미 먹었대요')?.slotTime).toBe('08:00');
  });

  it('기록할 약이 없으면 묻지 않는다', () => {
    expect(stepOf(adhd(['19:00']))).toBeNull();
  });
});

describe('진통제 환자에게 묻는 것', () => {
  it('너무 자주 먹었으면 통화로 확인한 것으로 닫는다 (D10)', () => {
    const step = stepOf(prn, [taken('06:00'), taken('08:00')]);
    expect(labels(step)).toEqual(['확인했어요', '또 먹었대요', '안 받아요']);
    expect(entryOf(step, '확인했어요')).toEqual({ status: 'ACK' });
    expect(entryOf(step, '안 받아요')).toEqual({ status: 'UNREACHED' });
  });

  it('먹어도 되는 간격이면 바로, 아니면 한 번 묻고 기록한다 (D4)', () => {
    expect(entryOf(stepOf(prn), '먹었대요')).toEqual({ status: 'TAKEN' });

    const ask = nextOf(stepOf(prn, [taken('08:00')]), '먹었대요');
    expect(ask?.isWarning).toBe(true);
    expect(entryOf(ask, '기록')).toEqual({ status: 'TAKEN' });
  });
});

describe('카드의 말', () => {
  it('왜 전화하는지를 제목으로 말한다', () => {
    expect(textOf(adhd(['08:00'])).title).toBe('08:00 약을 먹었는지 몰라요');
    expect(textOf(prn, [taken('06:00'), taken('08:00')]).title).toBe('6시간마다 먹을 약을 2시간 만에 또 먹었어요');
    expect(textOf(prn, ['01:00', '02:00', '03:00', '04:00', '05:00'].map(taken)).title).toBe('하루에 먹을 수 있는 횟수를 넘겼어요');
  });

  it('간격을 여러 번 어겼으면 가장 짧았던 간격을 말한다', () => {
    expect(textOf(prn, ['04:00', '05:30', '09:00'].map(taken)).title).toBe('6시간마다 먹을 약을 1시간\u00a030분 만에 또 먹었어요');
    expect(textOf(prn, [taken('09:00'), { ...taken('09:00'), id: 'log-again' }]).title).toBe('6시간마다 먹을 약을 곧바로 또 먹었어요');
  });

  it('목록에는 이유를 짧게 적는다', () => {
    expect(textOf(prn, [taken('06:00'), taken('08:00')]).short).toBe('2시간 만에 또 먹음');
    expect(textOf(adhd(['08:00'])).short).toBe('08:00 약 기록 없음');
  });

  it('빨강은 진통제를 잘못 먹어 전화할 사람에게만 준다', () => {
    const violation = [taken('06:00'), taken('08:00')];
    const acked: DoseLog = { ...missedCall({ patientId: 'p' }), status: 'ACK', at: at('09:00') };
    expect(textOf(prn, violation).isDanger).toBe(true);
    expect(textOf(prn, [...violation, acked]).isDanger).toBe(false);
    expect(textOf(adhd(['08:00'])).isDanger).toBe(false);
  });

  it('진통제는 횟수와 다음 시각을 사실로만 적는다', () => {
    expect(textOf(prn, [taken('06:00'), taken('08:00')]).facts).toEqual([
      '하루 4번까지인 약을 오늘 2번 먹었어요.',
      '6시간 간격으로 세면 다음은 14:00부터예요.',
    ]);
  });

  it('하루 횟수를 다 썼으면 다음 시각을 말하지 않는다', () => {
    const logs = [taken('06:00'), taken('08:00')];
    expect(textOf({ ...prn, maxDailyDoses: 2 }, logs).facts).toEqual(['하루 2번까지인 약을 오늘 2번 먹었어요.', '오늘 먹을 수 있는 횟수를 다 썼어요.']);
    expect(textOf({ ...prn, maxDailyDoses: 1 }, logs).facts.join()).not.toContain('다음은');
  });

  it('안 받은 전화와 통화로 확인한 시각을 적는다', () => {
    expect(textOf(adhd(['08:00']), [missedCall({ slotTime: '08:00' })]).facts).toContain('09:10에 전화했지만 안 받았어요.');
    const violation = [taken('06:00'), taken('08:00')];
    expect(textOf(prn, [...violation, missedCall({ patientId: 'p' })]).facts).toContain('09:10에 전화했지만 안 받았어요.');
    const acked: DoseLog = { ...missedCall({ patientId: 'p' }), status: 'ACK', at: at('09:00') };
    expect(textOf(prn, [...violation, acked]).facts).toContain('09:00에 통화로 확인했어요.');
  });

  it('여러 번 먹는 약은 아직 기록이 없으면 시간 줄에 맡기고, 결과가 있으면 함께 적는다', () => {
    expect(textOf(adhd(['08:00', '19:00'])).facts).toEqual(['먹을 시간이 1시간 넘게 지났는데 기록이 없어요.']);
    const log: DoseLog = {
      id: 'ui-log-2', patientId: 'a', status: 'TAKEN', at: now, source: 'CAREGIVER', slotTime: '08:00', contactOutcome: 'TAKEN_ON_CALL',
    };
    const text = textOf(adhd(['08:00', '19:00']), [log]);
    expect(text.title).toBe('다음 약은 19:00이에요');
    expect(text.facts).toEqual(['오늘 약: 08:00 전화받고 먹음, 19:00 아직']);
  });
});
