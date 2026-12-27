import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDashboard } from './useDashboard';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore, makeAnchor } from '@/features/medication/store/clockStore';
import { addDays, startOfDay, slotToMs } from '@/shared/clock/time';
import type { AdhdPatient, DoseLog, Patient } from '@/features/medication/model/types';

const anchor = makeAnchor(new Date(2026, 7, 28)); // 09:30
const ds = startOfDay(anchor);

const adhd = (id: string, slots: string[]): AdhdPatient =>
  ({ id, name: `환자${id}`, age: 60, medName: '아토목세틴', type: 'ADHD', slots });

// 첫 환자는 처리 완료(DONE), 둘째는 확인 필요(URGENT): 정렬이 뒤집혀야 정상이다.
const patients: Patient[] = [adhd('done', ['08:00']), adhd('urgent', ['08:00'])];
const takenLog: DoseLog = {
  id: 'seed-1', patientId: 'done', status: 'TAKEN', at: slotToMs(ds, '08:05'), source: 'PATIENT', slotTime: '08:00',
};

beforeEach(() => {
  useClockStore.setState({ now: anchor });
  useDoseStore.setState({ logs: [takenLog], pendingUndo: null, error: null });
});

describe('useDashboard', () => {
  it('판정과 집계를 만들고 위험한 환자를 위로 정렬한다', () => {
    const { result } = renderHook(() => useDashboard(patients));

    expect(result.current.order).toEqual(['urgent', 'done']);
    expect(result.current.assessments.get('urgent')!.level).toBe('URGENT');
    expect(result.current.stats.levels).toMatchObject({ URGENT: 1, DONE: 1 });
    expect(result.current.stats.rate).toBeCloseTo(0.5); // 지난 도즈 2건 중 1건 처리
  });

  it('연락한 다음 약의 결과를 문장으로 준다. 등급과 순서는 바뀌지 않는다', () => {
    const contact: DoseLog = { ...takenLog, id: 'seed-0', at: slotToMs(addDays(ds, -1), '09:10'), source: 'CAREGIVER' };
    useDoseStore.setState({ logs: [contact, takenLog] });
    const { result } = renderHook(() => useDashboard(patients));

    expect(result.current.followUps.get('done')?.replaceAll('\u00a0', ' ')).toBe('어제 08:00 약 연락 뒤, 오늘 08:00 약은 스스로 먹음');
    expect(result.current.followUps.has('urgent')).toBe(false);
    expect(result.current.order).toEqual(['urgent', 'done']);
    expect(result.current.assessments.get('done')!.level).toBe('DONE');
  });

  it('기록해도 순서는 그대로다. 재정렬은 명시적 새로고침에서만 일어난다 (D5)', () => {
    const { result } = renderHook(() => useDashboard(patients));
    expect(result.current.order).toEqual(['urgent', 'done']);

    act(() => {
      useDoseStore.setState({
        logs: [takenLog, { ...takenLog, id: 'seed-2', patientId: 'urgent' }],
      });
    });

    expect(result.current.assessments.get('urgent')!.level).toBe('DONE'); // 판정은 즉시 바뀌고
    expect(result.current.order).toEqual(['urgent', 'done']); // 행은 튀지 않는다

    act(() => result.current.resort());
    expect(result.current.order).toEqual(['done', 'urgent']);
  });

  it('가상 시간이 바뀌면 순서를 다시 잡는다', () => {
    const { result } = renderHook(() => useDashboard(patients));

    act(() => {
      useDoseStore.setState({ logs: [takenLog, { ...takenLog, id: 'seed-3', patientId: 'urgent' }] });
      useClockStore.setState({ now: anchor + 3_600_000 });
    });

    expect(result.current.order).toEqual(['done', 'urgent']);
  });
});
