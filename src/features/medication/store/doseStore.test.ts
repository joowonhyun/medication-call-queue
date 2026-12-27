import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useDoseStore } from './doseStore';
import type { DoseLog } from '@/features/medication/model/types';

const log: DoseLog = { id: 'l1', patientId: 'pt-1', status: 'TAKEN', at: 1000, source: 'CAREGIVER', slotTime: '08:00' };

beforeEach(() => {
  vi.useFakeTimers();
  useDoseStore.setState({ logs: [], pendingUndo: null, error: null, failNext: false });
});

describe('doseStore', () => {
  it('addDose는 즉시 반영된다 (낙관적)', () => {
    void useDoseStore.getState().actions.addDose(log);
    expect(useDoseStore.getState().logs).toHaveLength(1); // API 응답 전
  });

  it('성공 시 로그 유지 + undo 대기 등록, 5초 후 undo 창 닫힘', async () => {
    const p = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    expect(useDoseStore.getState().pendingUndo?.id).toBe('l1');
    await vi.advanceTimersByTimeAsync(5000);
    expect(useDoseStore.getState().pendingUndo).toBeNull();
    expect(useDoseStore.getState().logs).toHaveLength(1);
  });

  it('실패 시 롤백 + 에러 노출', async () => {
    useDoseStore.getState().actions.setFailNext(true);
    const p = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    expect(useDoseStore.getState().logs).toHaveLength(0);
    expect(useDoseStore.getState().error).toBeTruthy();
  });

  it('undoLast는 낙관적으로 제거하고, 삭제가 성공하면 그대로 둔다', async () => {
    const p = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    const u = useDoseStore.getState().actions.undoLast();
    expect(useDoseStore.getState().logs).toHaveLength(0); // 즉시 제거
    await vi.advanceTimersByTimeAsync(400);
    await u;
    expect(useDoseStore.getState().logs).toHaveLength(0); // 성공 유지
  });

  it('삭제가 실패하면 끝이 아니라 원래 자리에 되돌린다. 순서가 곧 ACK 판정이다 (D10)', async () => {
    const first = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await first;

    // 실행 취소가 삭제 응답을 기다리는 400ms 사이에 같은 환자의 다음 기록이 들어온다.
    useDoseStore.getState().actions.setFailNext(true); // 이 실패는 undoLast가 가져간다
    const undo = useDoseStore.getState().actions.undoLast();
    expect(useDoseStore.getState().logs).toHaveLength(0); // 즉시 제거

    const next = useDoseStore.getState().actions.addDose({ ...log, id: 'l2', at: 2000 });
    await vi.advanceTimersByTimeAsync(400);
    await Promise.all([undo, next]);

    // 끝에 붙이면 ['l2', 'l1']이 되어, 나중에 기록한 l2가 먼저 한 것으로 읽힌다.
    expect(useDoseStore.getState().logs.map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(useDoseStore.getState().error).toBeTruthy();
  });

  it('진통제는 시각이 같아도 ID가 다르면 둘 다 남는다. 확인하고 누른 두 번째 복용을 버리면 안 된다', () => {
    const first: DoseLog = { id: 'a', patientId: 'p1', status: 'TAKEN', at: 1000, source: 'CAREGIVER' };

    void useDoseStore.getState().actions.addDose(first);
    void useDoseStore.getState().actions.addDose({ ...first, id: 'b' });

    expect(useDoseStore.getState().logs).toHaveLength(2);
  });

  it('슬롯 기록은 ID가 달라도 같은 시각이면 버린다. 연락 안 됨은 눌러도 버튼이 남아 새 ID로 또 눌린다', () => {
    const first: DoseLog = { ...log, status: 'UNREACHED' };

    void useDoseStore.getState().actions.addDose(first);
    void useDoseStore.getState().actions.addDose({ ...first, id: 'l2' });

    expect(useDoseStore.getState().logs).toHaveLength(1);
  });

  it('ID가 같은 기록은 버린다. 연타 한 번이 복용 2회가 되면 안 된다', async () => {
    const first: DoseLog = { id: 'a', patientId: 'p1', status: 'TAKEN', at: 1000, source: 'CAREGIVER' };
    const second: DoseLog = { ...first, at: 1200 }; // 실제 시계라면 연타 사이에 시각이 조금 어긋난다

    const p1 = useDoseStore.getState().actions.addDose(first);
    const p2 = useDoseStore.getState().actions.addDose(second);
    expect(useDoseStore.getState().logs).toHaveLength(1); // 두 번째는 저장까지 가지 않는다

    await vi.advanceTimersByTimeAsync(400);
    await Promise.all([p1, p2]);
    expect(useDoseStore.getState().logs).toHaveLength(1);
  });

  it('시각이 다르면 같은 환자라도 별개의 복용으로 남는다', async () => {
    const first: DoseLog = { id: 'a', patientId: 'p1', status: 'TAKEN', at: 1000, source: 'CAREGIVER' };

    const p1 = useDoseStore.getState().actions.addDose(first);
    await vi.advanceTimersByTimeAsync(400);
    await p1;
    const p2 = useDoseStore.getState().actions.addDose({ ...first, id: 'b', at: 2000 });
    await vi.advanceTimersByTimeAsync(400);
    await p2;

    expect(useDoseStore.getState().logs).toHaveLength(2);
  });

  it('actions 객체는 상태가 바뀌어도 그대로다. 컴포넌트가 액션 때문에 리렌더되지 않는다', async () => {
    const before = useDoseStore.getState().actions;
    const p = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;

    expect(useDoseStore.getState().logs).toHaveLength(1);
    expect(useDoseStore.getState().actions).toBe(before);
  });

  it('먼저 건 undo 타이머가 뒤이은 기록의 실행 취소를 지우지 않는다', async () => {
    const first = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await first;

    await vi.advanceTimersByTimeAsync(1000); // 첫 타이머가 아직 살아 있는 동안
    const second = useDoseStore.getState().actions.addDose({ ...log, id: 'l2', at: 2000 });
    await vi.advanceTimersByTimeAsync(400);
    await second;

    await vi.advanceTimersByTimeAsync(4000); // 첫 기록의 5초가 지나는 시점
    expect(useDoseStore.getState().pendingUndo?.id).toBe('l2'); // 두 번째 기록의 창은 살아 있어야 한다
  });

  it('실패 주입은 한 번 쓰이면 꺼진다. 화면의 체크도 같은 값을 본다', async () => {
    useDoseStore.getState().actions.setFailNext(true);
    const p = useDoseStore.getState().actions.addDose(log);
    await vi.advanceTimersByTimeAsync(400);
    await p;
    expect(useDoseStore.getState().logs).toHaveLength(0); // 롤백됨
    expect(useDoseStore.getState().failNext).toBe(false); // 소진되면서 체크도 풀린다

    const next = useDoseStore.getState().actions.addDose({ ...log, id: 'l2', at: 2000 });
    await vi.advanceTimersByTimeAsync(400);
    await next;
    expect(useDoseStore.getState().logs).toHaveLength(1); // 다음 저장은 성공한다
  });
});
