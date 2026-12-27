import { describe, it, expect } from 'vitest';
import { buildCallQueue } from './callQueue';
import { formatIntro } from './formatIntro';
import type { AdhdPatient, DoseLog, PainkillerPatient } from './types';
import { makeAnchor } from '@/features/medication/stores/clockStore';
import { slotToMs, startOfDay } from '@/shared/clock/time';

const now = makeAnchor(new Date(2026, 7, 28)); // 09:30
const adhd = (id: string, slots = ['08:00']): AdhdPatient => ({ id, name: id, age: 60, medName: '아토목세틴', type: 'ADHD', slots });
const prn: PainkillerPatient = {
  id: 'prn', name: 'prn', age: 60, medName: '이부프로펜', type: 'PAINKILLER', minIntervalHours: 6, maxDailyDoses: 4,
};
const tooSoon: DoseLog[] = ['06:00', '08:00'].map((t) => ({
  id: `log-${t}`, patientId: 'prn', status: 'TAKEN', at: slotToMs(startOfDay(now), t), source: 'PATIENT',
}));

describe('formatIntro', () => {
  it('맡은 사람 중 몇 명에게 왜 전화하는지 말하고, 명단은 맡은 순서 그대로 둔다', () => {
    const patients = [adhd('a'), adhd('evening', ['19:00']), prn, adhd('b')];
    const { title, groups, names } = formatIntro(patients, buildCallQueue(patients, tooSoon, now));

    expect(title).toBe('맡은 환자 4명 중 오늘\u00a0전화할 사람은 3명');
    expect(groups).toEqual([
      { look: 'danger', count: 1, text: '약을 너무 자주 먹었어요' },
      { look: 'call', count: 2, text: '약을 먹었는지 몰라요' },
      { look: 'none', count: 1, text: '지금은 전화 안 해도 돼요' },
    ]);
    expect(names.map((n) => [n.name, n.look])).toEqual([['a', 'call'], ['evening', 'none'], ['prn', 'danger'], ['b', 'call']]);
  });

  it('해당하는 사람이 없는 이유는 적지 않는다', () => {
    const patients = [adhd('a')];
    expect(formatIntro(patients, buildCallQueue(patients, [], now)).groups).toEqual([
      { look: 'call', count: 1, text: '약을 먹었는지 몰라요' },
    ]);
  });
});
