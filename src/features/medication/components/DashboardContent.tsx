import { useMemo } from 'react';
import { generateLogs } from '@/features/medication/data/mockLogs';
import { generatePatients } from '@/features/medication/data/mockPatients';
import { useDoseStore } from '@/features/medication/store/doseStore';
import { useClockStore } from '@/features/medication/store/clockStore';
import { useDashboard } from '@/features/medication/hooks/useDashboard';
import { Header } from './Header';
import { StatTiles } from './StatTiles';
import { TypeTablePanel } from './TypeTablePanel';
import { PatientQueuePanel } from './PatientQueuePanel';
import { UndoToast } from './UndoToast';
import { DemoPanel } from './DemoPanel';

// 앵커 시점 기준으로 오늘 로그를 만든다 (앵커 상대 오프셋, D7).
// 첫 렌더 전에 채운다: 정렬 스냅샷이 마운트 effect에서 떠지기 때문에,
// effect로 seed하면 스냅샷이 "로그 0건" 기준으로 굳어 첫 화면 순서가 틀어진다.
const patients = generatePatients();
useDoseStore.getState().actions.seed(generateLogs(patients, useClockStore.getState().now));

export const DashboardContent = () => {
  const { assessments, stats, order, resort } = useDashboard(patients);
  const byId = useMemo(() => new Map(patients.map((p) => [p.id, p])), []);

  return (
    <div className="mx-auto max-w-md space-y-4 px-5 pt-0 pb-32 lg:max-w-6xl">
      <Header onRefresh={resort} />
      <StatTiles stats={stats} />

      <TypeTablePanel stats={stats} />

      <PatientQueuePanel patients={byId} order={order} assessments={assessments} />

      <UndoToast />
      <DemoPanel />
    </div>
  );
}
