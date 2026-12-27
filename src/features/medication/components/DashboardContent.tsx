import { useCallQueue } from '@/features/medication/hooks/useCallQueue';
import { demoPatients } from '@/features/medication/mocks/demoData';
import { AllDone } from './AllDone';
import { CallCard } from './CallCard';
import { CallProgress } from './CallProgress';
import { DemoPanel } from './DemoPanel';
import { Intro } from './Intro';
import { PatientRows } from './PatientRows';
import { UndoToast } from './UndoToast';

const SECTION_TITLE = 'mb-1 text-base font-semibold text-ink-sub';

/**
 * 한 번에 한 사람만 크게 보여 주고 나머지는 회색 바탕의 목록에 둔다.
 * 휴대폰에서는 목록이 카드 아래, 넓은 화면에서는 왼쪽이다. 넓은 화면은 카드와 목록이 나란히 보이므로
 * 목록에 지금 사람도 넣고, 휴대폰에서는 바로 위에 있는 사람을 되풀이하지 않게 숨긴다.
 */
export const DashboardContent = () => {
  const { queue, current, isStarted, start, hasNext, open, advance } = useCallQueue(demoPatients);
  const { now, waiting, retry, rest } = queue;
  const rows = { current, now, onOpen: open };

  if (!isStarted) return <Intro patients={demoPatients} queue={queue} onStart={start} />;

  return (
    <main className="grid min-h-dvh grid-rows-[auto_auto_1fr] md:grid-cols-[360px_1fr] md:grid-rows-[auto_1fr]">
      <CallProgress queue={queue} />

      <div className="min-w-0 px-6 pt-5 pb-6 md:col-start-2 md:row-span-2 md:row-start-1 md:px-10 lg:px-14">
        <div className="max-w-2xl">
          {current ? (
            <CallCard key={`${current.patient.id}-${now}`} entry={current} now={now} onRecorded={advance} />
          ) : (
            <AllDone queue={queue} />
          )}
        </div>
      </div>

      <div className="space-y-6 bg-fill px-6 pt-5 pb-28 md:pt-2">
        {waiting.length > 0 && (
          <section className={hasNext ? 'max-md:[&_[aria-current=true]]:hidden' : 'max-md:hidden'}>
            <h2 className={`${SECTION_TITLE} md:sr-only`}>다음</h2>
            <PatientRows entries={waiting} {...rows} />
          </section>
        )}

        {retry.length > 0 && (
          <section>
            <h2 className={SECTION_TITLE}>안 받은 사람</h2>
            <PatientRows entries={retry} {...rows} />
          </section>
        )}

        <details>
          <summary className="cursor-pointer text-base font-semibold text-ink-sub">전화 안 해도 되는 {rest.length}명 보기</summary>
          <div className="mt-2">
            <PatientRows entries={rest} {...rows} />
          </div>
        </details>

        <DemoPanel />
      </div>

      <UndoToast patients={demoPatients} />
    </main>
  );
};
