import { useCallQueue } from '@/features/medication/hooks/useCallQueue';
import { demoPatients } from '@/features/medication/mocks/demoData';
import { CallCard } from './CallCard';
import { CallProgress } from './CallProgress';
import { DemoPanel } from './DemoPanel';
import { PatientRows } from './PatientRows';
import { UndoToast } from './UndoToast';

const SECTION_TITLE = 'mb-2 text-[15px] font-bold';

/** 한 번에 한 사람만 크게 보여 준다. 넓은 화면에서는 카드 옆에 나머지 순서를 둔다. */
export const DashboardContent = () => {
  const { queue, current, upNext, open, advance } = useCallQueue(demoPatients);
  const { now, retry, rest } = queue;

  return (
    <main className="mx-auto max-w-md px-5 pt-6 pb-28 lg:max-w-5xl">
      <CallProgress queue={queue} />

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-2">
        {current && <CallCard key={`${current.patient.id}-${now}`} entry={current} now={now} onRecorded={advance} />}

        <div className="space-y-6">
          {upNext.length > 0 && (
            <section>
              <h2 className={SECTION_TITLE}>다음 순서</h2>
              <PatientRows entries={upNext} now={now} onOpen={open} />
            </section>
          )}

          {retry.length > 0 && (
            <section>
              <h2 className={SECTION_TITLE}>전화를 안 받은 사람</h2>
              <PatientRows entries={retry} now={now} onOpen={open} />
            </section>
          )}

          <details>
            <summary className="cursor-pointer text-[15px] font-bold">전화 안 해도 되는 {rest.length}명 보기</summary>
            <div className="mt-2">
              <PatientRows entries={rest} now={now} onOpen={open} />
            </div>
          </details>

          <DemoPanel />
        </div>
      </div>

      <UndoToast patients={demoPatients} />
    </main>
  );
};
