import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TimeControls } from './TimeControls';
import { demoLogs, demoPatients, mergeLogs } from '@/features/medication/data/demoData';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { makeAnchor, useClockStore } from '@/features/medication/store/clockStore';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { addDays, startOfDay } from '@/shared/clock/time';
import type { DoseLog } from '@/features/medication/model/types';

const anchor = makeAnchor(new Date(2026, 7, 28));

const urgentCount = () => {
  const { logs } = useDoseStore.getState();
  const now = useClockStore.getState().now;
  return demoPatients.filter((p) => assessPatient(p, logs, now).level === 'URGENT').length;
};

beforeEach(() => {
  useClockStore.setState({ now: anchor, base: anchor });
  useDoseStore.setState({ logs: demoLogs(anchor, anchor), pendingUndo: null, error: null, failNext: false });
});

describe('TimeControls', () => {
  it('하루를 옮기면 기록도 그 날 것으로 다시 만들어진다. 시계만 옮기면 전원이 확인 필요로 올라온다', () => {
    render(<TimeControls />);

    fireEvent.click(screen.getByText('+1일'));

    const next = addDays(anchor, 1);
    expect(useClockStore.getState().now).toBe(next);
    expect(useDoseStore.getState().logs).toEqual(mergeLogs(demoLogs(next, anchor), []));
    expect(urgentCount()).toBeLessThan(10); // 소수를 고르는 화면으로 남는다 (기록을 안 옮기면 17명으로 튄다)
  });

  it('날짜를 옮겼다 돌아와도 담당자가 남긴 기록은 살아 있다', () => {
    const mine: DoseLog = { id: 'ui-log-1', patientId: 'pt-1', status: 'TAKEN', at: anchor, source: 'CAREGIVER', slotTime: '08:00' };
    useDoseStore.setState({ logs: [...demoLogs(anchor, anchor), mine] });
    render(<TimeControls />);

    fireEvent.click(screen.getByText('+1일'));
    expect(useDoseStore.getState().logs).toContainEqual(mine); // 다른 날에도 배열에는 남고
    fireEvent.click(screen.getByText('-1일'));
    expect(useDoseStore.getState().logs).toContainEqual(mine); // 돌아오면 화면에 다시 보인다
  });

  it('시간만 옮겨도 그 사이 환자 기록이 쌓이고, 이미 본 기록은 그대로다', () => {
    render(<TimeControls />);
    const seen = useDoseStore.getState().logs;

    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByText('+1시간')); // 13:30, 12:00 슬롯의 유예가 끝난 뒤

    const { logs } = useDoseStore.getState();
    expect(useClockStore.getState().now).toBe(anchor + 4 * 3_600_000);
    expect(logs).toEqual(expect.arrayContaining(seen));
    expect(logs.some((l) => l.slotTime === '12:00' && startOfDay(l.at) === startOfDay(anchor))).toBe(true);
  });

  it('초기화는 앱을 연 시점으로 돌아간다', () => {
    render(<TimeControls />);
    fireEvent.click(screen.getByText('+1일'));
    fireEvent.click(screen.getByText('초기화'));
    expect(useClockStore.getState().now).toBe(anchor);
  });
});
