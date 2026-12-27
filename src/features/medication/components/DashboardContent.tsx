import { useMemo } from 'react';
import { demoPatients } from '@/features/medication/data/demoData';
import { useDashboard } from '@/features/medication/hooks/useDashboard';
import { Header } from './Header';
import { StatTiles } from './StatTiles';
import { TypeTablePanel } from './TypeTablePanel';
import { PatientQueuePanel } from './PatientQueuePanel';
import { UndoToast } from './UndoToast';
import { DemoPanel } from './DemoPanel';

export const DashboardContent = () => {
  const { assessments, followUps, stats, order, resort } = useDashboard(demoPatients);
  const byId = useMemo(() => new Map(demoPatients.map((p) => [p.id, p])), []);

  return (
    <div className="mx-auto max-w-md space-y-4 px-5 pt-0 pb-32 lg:max-w-6xl">
      <Header onRefresh={resort} />
      <StatTiles stats={stats} />

      <TypeTablePanel stats={stats} />

      <PatientQueuePanel patients={byId} order={order} assessments={assessments} followUps={followUps} />

      <UndoToast />
      <DemoPanel />
    </div>
  );
}
