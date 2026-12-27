import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PatientCard } from './PatientCard';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore, makeAnchor } from '@/features/medication/store/clockStore';
import type { AdhdPatient } from '@/features/medication/model/types';

const anchor = makeAnchor(new Date(2026, 7, 28));
const patient: AdhdPatient = { id: 'pt-1', name: '김가온', age: 62, medName: '아토목세틴', type: 'ADHD', slots: ['08:00'] };

beforeEach(() => {
  useClockStore.setState({ now: anchor });
  useDoseStore.setState({ logs: [], pendingUndo: null, error: null });
});

describe('PatientCard', () => {
  it('전화받고 먹었어요 탭 → 연락 결과까지 낙관적으로 즉시 기록된다 (source=CAREGIVER)', () => {
    const a = assessPatient(patient, [], anchor);
    render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    fireEvent.click(screen.getByText('전화받고 먹었어요'));
    const logs = useDoseStore.getState().logs;
    expect(logs).toHaveLength(1);
    expect(logs[0].source).toBe('CAREGIVER');
    expect(logs[0].slotTime).toBe('08:00');
    expect(logs[0].contactOutcome).toBe('TAKEN_ON_CALL');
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

  it('사유를 고르다 취소하면 아무것도 기록되지 않고 원래 버튼으로 돌아온다', () => {
    const a = assessPatient(patient, [], anchor);
    render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    fireEvent.click(screen.getByText('건너뜀'));
    expect(screen.getByText('외출 중')).toBeTruthy();

    fireEvent.click(screen.getByText('취소'));

    expect(useDoseStore.getState().logs).toHaveLength(0);
    expect(screen.queryByText('외출 중')).toBeNull();
    expect(screen.getByText('건너뜀')).toBeTruthy();
    expect(screen.getByText('전화받고 먹었어요')).toBeTruthy();
  });

  it('연락한 다음 약의 결과는 있을 때만 한 줄로 보인다', () => {
    const a = assessPatient(patient, [], anchor);
    const { rerender } = render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    expect(screen.queryByText(/지난 연락/)).toBeNull();
    rerender(<ul><PatientCard patient={patient} assessment={a} followUp="지난 연락(어제 08:00 약) 뒤 다음 약은 스스로 먹음" /></ul>);
    expect(screen.getByText('지난 연락(어제 08:00 약) 뒤 다음 약은 스스로 먹음')).toBeTruthy();
  });

  it('건너뜀은 사유 선택을 거친다', () => {
    const a = assessPatient(patient, [], anchor);
    render(<ul><PatientCard patient={patient} assessment={a} /></ul>);
    fireEvent.click(screen.getByText('건너뜀'));
    fireEvent.click(screen.getByText('외출 중'));
    expect(useDoseStore.getState().logs[0].skipReason).toBe('외출 중');
  });
});
