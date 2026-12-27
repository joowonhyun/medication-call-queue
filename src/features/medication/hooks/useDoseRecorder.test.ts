import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDoseRecorder } from './useDoseRecorder';
import { useDoseStore } from '@/features/medication/stores/doseStore';
import { useClockStore, makeAnchor } from '@/features/medication/stores/clockStore';
import type { AdhdPatient } from '@/features/medication/model/types';

const anchor = makeAnchor(new Date(2026, 7, 28));
const patient: AdhdPatient = { id: 'p1', name: '김가온', age: 62, medName: '아토목세틴', type: 'ADHD', slots: ['08:00'] };

beforeEach(() => {
  useClockStore.setState({ now: anchor });
  useDoseStore.setState({ logs: [], pendingUndo: null, error: null });
});

describe('useDoseRecorder', () => {
  it('대시보드에서 누른 기록은 담당자 대리 기록으로, 가상 시계 시각에 남는다 (D4/D7)', () => {
    const { result } = renderHook(() => useDoseRecorder(patient));

    act(() => result.current.record({ status: 'TAKEN', slotTime: '08:00' }));

    const [log] = useDoseStore.getState().logs;
    expect(log).toMatchObject({ patientId: 'p1', status: 'TAKEN', slotTime: '08:00', source: 'CAREGIVER', at: anchor });
  });

  it('화면이 갱신되기 전의 연타는 같은 ID라 한 번만 남는다', () => {
    const { result } = renderHook(() => useDoseRecorder(patient));

    act(() => {
      result.current.record({ status: 'TAKEN' });
      result.current.record({ status: 'TAKEN' });
    });

    expect(useDoseStore.getState().logs).toHaveLength(1);
  });
});
