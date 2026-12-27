import { useState } from 'react';
import type { Patient } from '@/features/medication/model/types';
import { buildCallQueue, resolveCurrent, type Focus } from '@/features/medication/model/callQueue';
import { useClockStore } from '@/features/medication/stores/clockStore';
import { useDoseStore } from '@/features/medication/stores/doseStore';
import { TAP_LOCK_MS } from './useCallResult';

/** 지금 누구에게 전화할 차례인지, 그리고 결과를 남긴 뒤 누구로 넘어가는지. */
export const useCallQueue = (patients: Patient[]) => {
  const logs = useDoseStore((s) => s.logs);
  const now = useClockStore((s) => s.now);
  const [focus, setFocus] = useState<Focus | null>(null);
  // 첫 화면을 닫은 실제 시각. 새로고침하면 기록도 사라지므로 저장하지 않고 첫 화면부터 다시 시작한다.
  const [startedAt, setStartedAt] = useState<number | null>(null);

  const queue = buildCallQueue(patients, logs, now);
  const current = resolveCurrent(queue, focus);

  return {
    queue,
    current,
    isStarted: startedAt !== null,
    /** 첫 화면을 닫고 가장 급한 사람부터 시작한다. */
    start: () => {
      setStartedAt(performance.now()); // 가상 시계는 멈춰 있어 두 번 누른 간격을 잴 수 없다
      window.scrollTo({ top: 0 });
    },
    /** 지금 사람 말고도 전화할 사람이 더 있는지. */
    hasNext: queue.waiting.some((e) => e !== current),
    /** 순서와 상관없이 고른 사람을 연다. 휴대폰은 목록이 카드 아래라 맨 위로 올려 줘야 바뀐 것이 보인다. */
    open: (id: string) => {
      // 시작 버튼 자리에 목록이 나타난다. 두 번 누른 손가락이 덜 급한 사람을 여는 것을 막는다.
      if (startedAt !== null && performance.now() - startedAt < TAP_LOCK_MS) return;
      setFocus({ id, at: now, isPinned: true });
      window.scrollTo({ top: 0 });
    },
    /** 결과를 남긴 뒤. 그 사람에게 물을 것이 더 남았으면 머물고, 아니면 다음 사람으로 간다. */
    advance: (id: string) => setFocus({ id, at: now, isPinned: false }),
  };
};
