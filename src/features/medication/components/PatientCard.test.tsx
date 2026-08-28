import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PatientCard } from './PatientCard';
import { assessPatient } from '../model/assessment';
import { useDoseStore } from '../store/doseStore';
import { useClockStore, makeAnchor } from '../../../shared/clock/clockStore';
import type { AdhdPatient } from '../model/types';

const anchor = makeAnchor(new Date(2026, 7, 28));
const patient: AdhdPatient = { id: 'pt-1', name: '김가온', age: 62, medName: '아토목세틴', type: 'ADHD', slots: ['08:00'] };

beforeEach(() => {
  useClockStore.setState({ now: anchor });
  useDoseStore.setState({ logs: [], pendingUndo: null, error: null });
});

describe('PatientCard', () => {
  it('먹었음 탭 → 낙관적으로 즉시 기록된다 (source=CAREGIVER)', () => {
    const a = assessPatient(patient, [], anchor);
    render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    fireEvent.click(screen.getByText('먹었음'));
    const logs = useDoseStore.getState().logs;
    expect(logs).toHaveLength(1);
    expect(logs[0].source).toBe('CAREGIVER');
    expect(logs[0].slotTime).toBe('08:00');
  });

  it('확인 필요 슬롯의 [연락 안 됨]은 항목을 닫지 않고 시도로 기록된다 (D9)', () => {
    const a = assessPatient(patient, [], anchor);
    render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    fireEvent.click(screen.getByText('연락 안 됨'));
    const logs = useDoseStore.getState().logs;
    expect(logs).toHaveLength(1);
    expect(logs[0].status).toBe('UNREACHED');
    expect(logs[0].slotTime).toBe('08:00');
  });

  it('건너뜀은 사유 선택을 거친다', () => {
    const a = assessPatient(patient, [], anchor);
    render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    fireEvent.click(screen.getByText('건너뜀'));
    fireEvent.click(screen.getByText('외출 중'));
    expect(useDoseStore.getState().logs[0].skipReason).toBe('외출 중');
  });
});
