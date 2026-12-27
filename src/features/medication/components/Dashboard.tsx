'use client';

import { useEffect, useState } from 'react';
import { demoLogs } from '@/features/medication/data/demoData';
import { useClockStore } from '@/features/medication/store/clockStore';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { DashboardContent } from './DashboardContent';

/**
 * 앱의 유일한 클라이언트 경계이자 마운트 게이트. 데모 데이터를 채우는 곳도 여기 하나다.
 * 이 아래(DashboardContent와 그 자식·훅)는 전부 클라이언트 그래프에 들어오므로
 * 각 파일에 'use client'를 다시 적지 않는다. 경계는 한 곳에만 있어야 읽힌다.
 *
 * 화면을 하이드레이션 이후에만 그린다. 이유가 둘이다.
 * 1. 시계 앵커가 '실행 시각'에서 나오므로 서버에서 미리 그린 값과 어긋난다.
 * 2. zustand는 하이드레이션 렌더에서 현재 상태가 아니라 초기 상태를 돌려준다.
 *    그 시점에 정렬 스냅샷을 뜨면 "로그 0건" 기준으로 굳어 첫 화면 순서가 통째로 틀어진다.
 *    그래서 본체를 자식으로 내려, 본체의 첫 렌더 자체가 하이드레이션 이후가 되게 한다.
 *
 * 시드도 같은 이유로 여기서 한다. 부모의 effect는 본체가 마운트되기 전에 돌기 때문에
 * 본체의 첫 렌더가 이미 채워진 로그를 본다. (본체 안에서 시드하면 스냅샷이 0건으로 굳는다.)
 */
export const Dashboard = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const { now, base } = useClockStore.getState();
    useDoseStore.getState().actions.seed(demoLogs(now, base));
    // oxlint-disable-next-line react/set-state-in-effect -- 하이드레이션 이후를 감지하는 것이 이 effect의 목적이다
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return <DashboardContent />;
}
