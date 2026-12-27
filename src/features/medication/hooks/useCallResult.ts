import { useEffect, useState } from 'react';
import type { CallEntry } from '@/features/medication/model/callQueue';
import { buildCallStep, type CallAction, type CallStep } from '@/features/medication/model/callSteps';
import { useDoseRecorder } from './useDoseRecorder';

// 버튼이 바뀐 직후 이만큼은 누를 수 없다. 두 번 누른 손가락이 새로 나타난 버튼을 누르는 것을 막는다.
export const TAP_LOCK_MS = 600;

/**
 * 통화 결과를 묻고 기록한다. 이유나 간격을 한 번 더 물을 때도 같은 자리의 버튼이 바뀐다.
 *
 * 같은 자리에서 버튼이 바뀌므로, 빠르게 두 번 누르면 읽지 않은 버튼(다음 약, 간격 확인의 '기록')이
 * 눌린다. 그래서 버튼이 바뀔 때마다 잠깐 잠근다. 환자가 바뀔 때는 카드의 key로 이 훅이 새로 시작한다.
 */
export const useCallResult = ({ patient, assessment }: CallEntry, onRecorded: (patientId: string) => void) => {
  const { record, logId } = useDoseRecorder(patient);
  const [asked, setAsked] = useState<CallStep | null>(null);
  const step = asked ?? buildCallStep(assessment);

  const buttonsKey = `${logId}|${step?.prompt}`; // 기록하거나 질문이 바뀌면 달라진다
  const [readyKey, setReadyKey] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setReadyKey(buttonsKey), TAP_LOCK_MS);
    return () => clearTimeout(timer);
  }, [buttonsKey]);

  const choose = (action: CallAction) => {
    if ('next' in action) {
      setAsked(action.next);
      return;
    }
    setAsked(null);
    record(action.entry);
    onRecorded(patient.id);
  };

  return { step, choose, cancel: asked ? () => setAsked(null) : null, isLocked: readyKey !== buttonsKey };
};
