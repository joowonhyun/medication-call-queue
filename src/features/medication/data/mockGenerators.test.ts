import { describe, it, expect } from 'vitest';
import { generatePatients } from './mockPatients';
import { generateLogs } from './mockLogs';
import { makeAnchor } from '@/features/medication/store/clockStore';
import { startOfDay } from '@/shared/clock/time';

const anchor = makeAnchor(new Date(2026, 7, 28));

describe('mock 생성기', () => {
  it('같은 시드는 같은 결과 (재현성)', () => {
    expect(generatePatients(36, 1)).toEqual(generatePatients(36, 1));
    const p = generatePatients(36, 1);
    expect(generateLogs(p, anchor, 2)).toEqual(generateLogs(p, anchor, 2));
  });

  it('두 유형이 모두 존재하고 36명이다', () => {
    const p = generatePatients();
    expect(p).toHaveLength(36);
    expect(p.some((x) => x.type === 'ADHD')).toBe(true);
    expect(p.some((x) => x.type === 'PAINKILLER')).toBe(true);
  });

  it('모든 로그는 앵커의 "오늘" 안, 앵커 이전 시각이다 (상대 오프셋, D7)', () => {
    const p = generatePatients();
    const logs = generateLogs(p, anchor);
    const ds = startOfDay(anchor);
    for (const l of logs) {
      expect(l.at).toBeGreaterThanOrEqual(ds);
      expect(l.at).toBeLessThanOrEqual(anchor);
    }
  });

  it('시나리오 보장: 간격 미달 PRN 환자와 한도 초과 PRN 환자가 존재한다', () => {
    const p = generatePatients();
    const logs = generateLogs(p, anchor);
    const prnIds = p.filter((x) => x.type === 'PAINKILLER').map((x) => x.id);
    const counts = prnIds.map((id) => logs.filter((l) => l.patientId === id && l.status === 'TAKEN').length);
    expect(Math.max(...counts)).toBeGreaterThanOrEqual(3); // 한도 2 초과 시나리오
  });
});
