import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDoseRecorder } from './useDoseRecorder';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore, makeAnchor } from '@/features/medication/store/clockStore';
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

    result.current.record({ status: 'TAKEN', slotTime: '08:00' });

    const [log] = useDoseStore.getState().logs;
    expect(log).toMatchObject({ patientId: 'p1', status: 'TAKEN', slotTime: '08:00', source: 'CAREGIVER', at: anchor });
  });
});
