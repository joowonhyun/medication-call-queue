import { useCallResult } from '@/features/medication/hooks/useCallResult';
import type { CallEntry } from '@/features/medication/model/callQueue';
import { BTN_DANGER, BTN_NEUTRAL } from './buttonStyles';

/** 통화 결과 버튼. 무엇을 묻고 무엇을 기록할지는 전부 model/callSteps가 정한다. */
export const CallResultButtons = ({ entry, onRecorded }: { entry: CallEntry; onRecorded: (patientId: string) => void }) => {
  const { step, choose, cancel, isLocked } = useCallResult(entry, onRecorded);
  if (!step) return null;

  return (
    <fieldset disabled={isLocked} className="mt-4 min-w-0 transition-opacity disabled:opacity-60">
      <legend className={`mb-2 text-sm font-bold ${step.isWarning ? 'text-danger' : 'text-ink-sub'}`}>{step.prompt}</legend>
      <div className="grid grid-cols-2 gap-2">
        {step.actions.map((action) => (
          <button
            key={action.label}
            type="button"
            className={step.isWarning ? BTN_DANGER : BTN_NEUTRAL}
            onClick={() => choose(action)}
          >
            {action.label}
          </button>
        ))}
        {cancel && (
          <button type="button" className={BTN_NEUTRAL} onClick={cancel}>
            돌아가기
          </button>
        )}
      </div>
    </fieldset>
  );
};
