import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PainkillerActions } from './PainkillerActions';
import type { PainkillerDetail } from '@/features/medication/model/assessment/types';

const detail = (over: Partial<PainkillerDetail> = {}): PainkillerDetail => ({
  kind: 'PAINKILLER',
  dosesToday: 1,
  maxDailyDoses: 4,
  lastTakenAt: null,
  nextAllowedAt: null, // 지금 복용 가능
  intervalViolations: 0,
  overMax: false,
  ackedAt: null,
  ...over,
});

const renderActions = (over: Partial<PainkillerDetail> = {}, isUrgent = false) => {
  const record = vi.fn();
  render(<PainkillerActions detail={detail(over)} isUrgent={isUrgent} record={record} />);
  return record;
};

describe('PainkillerActions', () => {
  it('복용 가능한 상태면 먹었음이 곧바로 기록된다 (일상 동작에는 마찰이 없다)', () => {
    const record = renderActions();
    fireEvent.click(screen.getByText('먹었음'));
    expect(record).toHaveBeenCalledWith({ status: 'TAKEN' });
  });

  it('간격이 안 됐으면 한 번 묻고, 기록을 눌러야 남는다 (D4)', () => {
    const record = renderActions({ nextAllowedAt: 1_000 });

    fireEvent.click(screen.getByText('먹었음'));
    expect(record).not.toHaveBeenCalled();
    expect(screen.getByText(/아직 복용 간격이 안 됐어요/)).toBeTruthy();

    fireEvent.click(screen.getByText('기록'));
    expect(record).toHaveBeenCalledWith({ status: 'TAKEN' });
  });

  it('묻는 중에 취소하면 아무것도 기록되지 않는다', () => {
    const record = renderActions({ nextAllowedAt: 1_000 });
    fireEvent.click(screen.getByText('먹었음'));
    fireEvent.click(screen.getByText('취소'));
    expect(record).not.toHaveBeenCalled();
    expect(screen.queryByText(/아직 복용 간격이 안 됐어요/)).toBeNull();
  });

  it('확인함은 조치 필요일 때만 나온다 (D10)', () => {
    renderActions({}, false);
    expect(screen.queryByText('확인함')).toBeNull();
  });
});
