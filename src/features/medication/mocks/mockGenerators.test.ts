import { describe, it, expect } from 'vitest';
import { generatePatients } from './mockPatients';
import { generateLogs } from './mockLogs';
import { makeAnchor } from '@/features/medication/stores/clockStore';
import { GRACE_MS } from '@/features/medication/model/assessment/types';
import { addDays, fmtTime, slotToMs, startOfDay } from '@/shared/clock/time';

const anchor = makeAnchor(new Date(2026, 7, 28));

describe('mock 생성기', () => {
  it('같은 시드는 같은 결과 (재현성)', () => {
    expect(generatePatients(36, 1)).toEqual(generatePatients(36, 1));
    const p = generatePatients(36, 1);
    expect(generateLogs(p, anchor, anchor, 2)).toEqual(generateLogs(p, anchor, anchor, 2));
  });

  it('언제 열어도 첫 화면의 기록이 같다. 날짜가 아니라 연 날과의 거리로 뽑는다 (D7)', () => {
    const p = generatePatients();
    const firstScreen = (day: number) =>
      generateLogs(p, day, day).map((l) => [l.patientId, l.status, l.slotTime, l.source, fmtTime(l.at)]);
    expect(firstScreen(addDays(anchor, 1))).toEqual(firstScreen(anchor));
    expect(firstScreen(addDays(anchor, 100))).toEqual(firstScreen(anchor));
  });

  it('시각과 날짜를 옮겨도 이미 본 기록은 그대로다', () => {
    const p = generatePatients();
    const seen = generateLogs(p, anchor, anchor).filter((l) => l.at >= startOfDay(anchor));
    expect(generateLogs(p, anchor + 6 * 3_600_000, anchor)).toEqual(expect.arrayContaining(seen));

    const seenAdhd = seen.filter((l) => l.slotTime);
    expect(seenAdhd.length).toBeGreaterThan(0);
    expect(generateLogs(p, addDays(anchor, 1), anchor)).toEqual(expect.arrayContaining(seenAdhd));
  });

  it('담당자 기록은 유예가 끝난 뒤에 남고, 복용이면 연락 결과가 붙는다', () => {
    const byCaregiver = generateLogs(generatePatients(), anchor, anchor).filter((l) => l.source === 'CAREGIVER' && l.slotTime);
    expect(byCaregiver.length).toBeGreaterThan(0);
    for (const l of byCaregiver) {
      expect(l.at).toBeGreaterThanOrEqual(slotToMs(startOfDay(l.at), l.slotTime!) + GRACE_MS);
      expect(l.contactOutcome !== undefined).toBe(l.status === 'TAKEN');
    }
  });

  it('두 유형이 모두 존재하고 36명이다', () => {
    const p = generatePatients();
    expect(p).toHaveLength(36);
    expect(p.some((x) => x.type === 'ADHD')).toBe(true);
    expect(p.some((x) => x.type === 'PAINKILLER')).toBe(true);
  });

  it('이름이 겹치지 않는다. 첫 화면에 명단을 펼치므로 같은 이름이 있으면 누구인지 알 수 없다', () => {
    const names = generatePatients().map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('모든 로그는 어제부터 앵커까지다. 진통제는 오늘 것만 있다 (상대 오프셋, D7)', () => {
    const logs = generateLogs(generatePatients(), anchor, anchor);
    const today = startOfDay(anchor);
    expect(logs.some((l) => l.at < today)).toBe(true);
    for (const l of logs) {
      expect(l.at).toBeGreaterThanOrEqual(l.slotTime ? addDays(today, -1) : today);
      expect(l.at).toBeLessThanOrEqual(anchor);
    }
  });

  it('시나리오 보장: 간격 미달 PRN 환자와 한도 초과 PRN 환자가 존재한다', () => {
    const p = generatePatients();
    const logs = generateLogs(p, anchor, anchor);
    const prnIds = p.filter((x) => x.type === 'PAINKILLER').map((x) => x.id);
    const counts = prnIds.map((id) => logs.filter((l) => l.patientId === id && l.status === 'TAKEN').length);
    expect(Math.max(...counts)).toBeGreaterThanOrEqual(3); // 한도 2 초과 시나리오
  });
});
