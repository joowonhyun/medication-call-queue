import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TimeControls } from './TimeControls';
import { demoLogs, demoPatients } from '@/features/medication/data/demoData';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { makeAnchor, useClockStore } from '@/features/medication/store/clockStore';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { addDays, startOfDay } from '@/shared/clock/time';

const anchor = makeAnchor(new Date(2026, 7, 28));

const urgentCount = () => {
  const { logs } = useDoseStore.getState();
  const now = useClockStore.getState().now;
  return demoPatients.filter((p) => assessPatient(p, logs, now).level === 'URGENT').length;
};

beforeEach(() => {
  useClockStore.setState({ now: anchor });
  useDoseStore.setState({ logs: demoLogs(anchor), pendingUndo: null, error: null, failNext: false });
});

describe('TimeControls', () => {
  it('하루를 옮기면 기록도 그 날 것으로 다시 만들어진다. 시계만 옮기면 전원이 확인 필요로 올라온다', () => {
    render(<TimeControls />);
    const before = urgentCount();

    fireEvent.click(screen.getByText('+1일'));

    expect(useClockStore.getState().now).toBe(addDays(anchor, 1));
    expect(useDoseStore.getState().logs.every((l) => startOfDay(l.at) === startOfDay(addDays(anchor, 1)))).toBe(true);
    expect(urgentCount()).toBe(before); // 판정 분포가 유지된다 (기록을 안 옮기면 6 → 17로 튄다)
  });

  it('같은 날 안에서 시간만 옮길 때는 기록을 건드리지 않는다', () => {
    render(<TimeControls />);
    const logs = useDoseStore.getState().logs;

    fireEvent.click(screen.getByText('+1시간'));

    expect(useClockStore.getState().now).toBe(anchor + 3_600_000);
    expect(useDoseStore.getState().logs).toBe(logs); // 담당자가 방금 남긴 기록이 살아 있어야 한다
  });
});
