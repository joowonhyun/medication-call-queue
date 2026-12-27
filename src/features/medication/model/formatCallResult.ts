import type { CallEntry } from './callQueue';
import { isContact } from './followUp';
import { formatSlot } from './formatCallCard';
import { isUiLog } from '@/shared/utils/id';

/** 통화를 마친 사람에게서 무엇을 알아냈는지. 환자가 스스로 남긴 약은 통화 결과가 아니라 뺀다. */
export const formatCallResult = ({ assessment: { detail } }: CallEntry, now: number) => {
  if (detail.kind === 'PAINKILLER') return '통화로 확인';
  return detail.slots
    .filter(({ log }) => log && isUiLog(log.id) && isContact(log, now))
    .map(formatSlot)
    .join(', ');
};
