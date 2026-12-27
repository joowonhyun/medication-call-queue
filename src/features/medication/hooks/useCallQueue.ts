import { useState } from 'react';
import type { Patient } from '@/features/medication/model/types';
import { buildCallQueue, resolveCurrent, type Focus } from '@/features/medication/model/callQueue';
import { useClockStore } from '@/features/medication/stores/clockStore';
import { useDoseStore } from '@/features/medication/stores/doseStore';

/** 지금 누구에게 전화할 차례인지, 그리고 결과를 남긴 뒤 누구로 넘어가는지. */
export const useCallQueue = (patients: Patient[]) => {
  const logs = useDoseStore((s) => s.logs);
  const now = useClockStore((s) => s.now);
  const [focus, setFocus] = useState<Focus | null>(null);

  const queue = buildCallQueue(patients, logs, now);
  const current = resolveCurrent(queue, focus);

  return {
    queue,
    current,
    /** 지금 사람 말고도 전화할 사람이 더 있는지. */
    hasNext: queue.waiting.some((e) => e !== current),
    /** 순서와 상관없이 고른 사람을 연다. 휴대폰은 목록이 카드 아래라 맨 위로 올려 줘야 바뀐 것이 보인다. */
    open: (id: string) => {
      setFocus({ id, at: now, isPinned: true });
      window.scrollTo({ top: 0 });
    },
    /** 결과를 남긴 뒤. 그 사람에게 물을 것이 더 남았으면 머물고, 아니면 다음 사람으로 간다. */
    advance: (id: string) => setFocus({ id, at: now, isPinned: false }),
  };
};
