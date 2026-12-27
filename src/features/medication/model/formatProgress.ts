import { fmtTime } from '@/shared/clock/time';
import type { CallQueue } from './callQueue';

const formatTitle = ({ waiting, retry }: CallQueue) =>
  waiting.length === 0 && retry.length > 0 ? `다시 전화할 사람 ${retry.length}명` : `전화할 사람 ${waiting.length}명`;

/** 맨 위 한 줄: 몇 명에게 걸면 되는지와 어디까지 했는지. 아직 한 일이 없으면 기준 시각을 적는다. */
export const formatProgress = (queue: CallQueue) => {
  const { now, waiting, retry, handledCount } = queue;
  const parts: string[] = [];
  if (handledCount > 0) parts.push(`${handledCount}명 끝`);
  if (retry.length > 0 && waiting.length > 0) parts.push(`${retry.length}명 안 받음`);
  return { title: formatTitle(queue), status: parts.length > 0 ? parts.join(', ') : `${fmtTime(now)} 기준` };
};

/** 전화할 사람이 없을 때 카드 자리에 넣을 말. */
export const formatAllDone = ({ retry, handledCount }: CallQueue) => {
  if (retry.length > 0) return { title: '한 번씩 다 걸었어요', guide: '안 받은 사람에게 나중에 다시 걸어 주세요.' };
  return {
    title: handledCount > 0 ? '지금 걸 전화를 모두 끝냈어요' : '지금은 전화할 사람이 없어요',
    guide: '약 먹을 시간이 지났는데 기록이 없는 사람이 생기면 여기에 나타나요.',
  };
};
