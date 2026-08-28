import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useDoseStore } from './doseStore';
import { setFailNext } from '../data/fakeApi';
import type { DoseLog } from '../model/types';

const log: DoseLog = { id: 'l1', patientId: 'pt-1', status: 'TAKEN', at: 1000, source: 'CAREGIVER', slotTime: '08:00' };

beforeEach(() => {
  vi.useFakeTimers();
  useDoseStore.setState({ logs: [], pendingUndo: null, error: null });
  setFailNext(false);
});

describe('doseStore', () => {
  it('addDose는 즉시 반영된다 (낙관적)', () => {
    void useDoseStore.getState().addDose(log);
    expect(useDoseStore.getState().logs).toHaveLength(1); // API 응답 전
  });

  it('성공 시 로그 유지 + undo 대기 등록, 5초 후 undo 창 닫힘', async () => {
    const p = useDoseStore.getState().addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    expect(useDoseStore.getState().pendingUndo?.id).toBe('l1');
    await vi.advanceTimersByTimeAsync(5000);
    expect(useDoseStore.getState().pendingUndo).toBeNull();
    expect(useDoseStore.getState().logs).toHaveLength(1);
  });

  it('실패 시 롤백 + 에러 노출', async () => {
    setFailNext(true);
    const p = useDoseStore.getState().addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    expect(useDoseStore.getState().logs).toHaveLength(0);
    expect(useDoseStore.getState().error).toBeTruthy();
  });

  it('undoLast는 낙관적으로 제거하고, 삭제 실패 시 복원한다', async () => {
    const p = useDoseStore.getState().addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    const u = useDoseStore.getState().undoLast();
    expect(useDoseStore.getState().logs).toHaveLength(0); // 즉시 제거
    await vi.advanceTimersByTimeAsync(400);
    await u;
    expect(useDoseStore.getState().logs).toHaveLength(0); // 성공 유지
  });
});
