import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Dashboard } from './Dashboard';
import { demoLogs, demoPatients } from '@/features/medication/data/demoData';
import { assessPatient } from '@/features/medication/model/assessment/assessPatient';
import { compareAssessments } from '@/features/medication/model/assessment/compare';
import { useClockStore } from '@/features/medication/store/clockStore';
import { useDoseStore } from '@/features/medication/store/doseStore';

/**
 * 첫 화면 순서가 '로그 0건' 기준으로 굳지 않는지 본다.
 * 시드가 본체보다 늦게 들어오면 여기서 잡힌다 (정렬이 생성 순서 그대로가 된다).
 */
describe('Dashboard', () => {
  it('마운트 직후 이미 로그가 채워진 상태로 정렬된다', () => {
    render(<Dashboard />);

    const { now, base } = useClockStore.getState();
    expect(useDoseStore.getState().logs.length).toBeGreaterThan(0);

    const logs = demoLogs(now, base);
    const expectedFirst = [...demoPatients].sort((a, b) =>
      compareAssessments(assessPatient(a, logs, now), assessPatient(b, logs, now)),
    )[0];

    const firstCard = screen.getByText('처리 대기열').closest('section')!.querySelector('li')!;
    expect(firstCard.textContent).toContain(expectedFirst.name);
    expect(firstCard.textContent).toContain('조치 필요'); // 큐 맨 위는 개입 대상이다
  });
});
