import { useCallResult } from '@/features/medication/hooks/useCallResult';
import type { CallEntry } from '@/features/medication/model/callQueue';
import { BTN, BTN_WARNING } from './buttonStyles';

/** 통화 결과 버튼. 무엇을 묻고 무엇을 기록할지는 전부 model/callSteps가 정한다. */
export const CallResultButtons = ({ entry, onRecorded }: { entry: CallEntry; onRecorded: (patientId: string) => void }) => {
  const { step, choose, cancel, isLocked } = useCallResult(entry, onRecorded);
  if (!step) return null;

  return (
    <fieldset disabled={isLocked} className="min-w-0 transition-opacity disabled:opacity-60">
      <legend className={step.isAfterCall ? 'sr-only' : 'py-3 text-lg font-semibold'}>{step.prompt}</legend>
      {/* 버튼이 셋이면 한 줄, 아니면 두 칸씩 놓는다 */}
      <div className="grid grid-cols-2 gap-2 has-[>:nth-child(3):last-child]:grid-cols-3">
        {step.actions.map((action) => (
          <button key={action.label} type="button" className={step.isWarning ? BTN_WARNING : BTN} onClick={() => choose(action)}>
            {action.label}
          </button>
        ))}
        {cancel && (
          <button type="button" className={BTN} onClick={cancel}>
            돌아가기
          </button>
        )}
      </div>
    </fieldset>
  );
};
