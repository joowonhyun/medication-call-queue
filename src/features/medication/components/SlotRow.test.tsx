import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SlotRow } from './SlotRow';
import type { SlotView } from '@/features/medication/model/assessment/types';

const buttons = () => screen.queryAllByRole('button').map((b) => b.textContent);

const renderSlot = (slot: SlotView) => {
  const record = vi.fn();
  render(<ul><SlotRow slot={slot} record={record} /></ul>);
  return record;
};

describe('SlotRow', () => {
  it('확인 필요 슬롯은 연락 결과 네 가지를 모두 보여준다 (D9)', () => {
    renderSlot({ time: '08:00', status: 'UNVERIFIED' });
    expect(buttons()).toEqual(['전화받고 먹었어요', '이미 먹었대요', '건너뜀', '연락 안 됨']);
  });

  it.each([
    ['전화받고 먹었어요', 'TAKEN_ON_CALL'],
    ['이미 먹었대요', 'ALREADY_TAKEN'],
  ] as const)('%s는 탭 한 번으로 복용과 연락 결과를 함께 기록한다', (label, contactOutcome) => {
    const record = renderSlot({ time: '08:00', status: 'UNVERIFIED' });
    fireEvent.click(screen.getByText(label));
    expect(record).toHaveBeenCalledExactlyOnceWith({ status: 'TAKEN', slotTime: '08:00', contactOutcome });
  });

  it('복용 시간의 먹었음에는 연락 결과를 남기지 않는다', () => {
    const record = renderSlot({ time: '08:00', status: 'DUE' });
    fireEvent.click(screen.getByText('먹었음'));
    expect(record).toHaveBeenCalledExactlyOnceWith({ status: 'TAKEN', slotTime: '08:00' });
  });

  it.each([
    ['TAKEN_ON_CALL', '전화 후 복용'],
    ['ALREADY_TAKEN', '이미 복용함'],
  ] as const)('닫힌 슬롯의 메모가 연락 결과(%s)를 구분한다', (contactOutcome, note) => {
    renderSlot({
      time: '08:00',
      status: 'TAKEN',
      log: { id: 'ui-log-1', patientId: 'pt-1', status: 'TAKEN', at: 0, source: 'CAREGIVER', slotTime: '08:00', contactOutcome },
    });
    expect(screen.getByText(new RegExp(note))).toBeTruthy();
  });

  it('유예 안(복용 시간)에는 연락 안 됨이 없다 — 알람이 일하는 시간이라 개입 대상이 아니다 (P2)', () => {
    renderSlot({ time: '08:00', status: 'DUE' });
    expect(buttons()).toEqual(['먹었음', '건너뜀']);
  });

  it('이미 닫힌 슬롯에는 버튼이 없다', () => {
    renderSlot({ time: '08:00', status: 'TAKEN' });
    expect(buttons()).toEqual([]);
  });

  it('연락 안 됨은 슬롯을 닫지 않고 시도로만 기록된다 (D9)', () => {
    const record = renderSlot({ time: '08:00', status: 'UNVERIFIED' });
    fireEvent.click(screen.getByText('연락 안 됨'));
    expect(record).toHaveBeenCalledWith({ status: 'UNREACHED', slotTime: '08:00' });
  });
});
