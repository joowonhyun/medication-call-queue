import { fmtTime } from '@/shared/clock/time';
import type { CallQueue } from './callQueue';

export interface ProgressText {
  title: string;
  count: string | null;
  guide: string;
}

const formatHeadline = ({ waiting, retry, handledCount }: CallQueue): ProgressText => {
  if (waiting.length > 0) {
    return {
      title: '오늘 전화할 사람',
      count: `${waiting.length}명`,
      guide: '급한 사람부터 전화하고 결과를 누르세요. 누르면 다음 사람으로 넘어갑니다.',
    };
  }
  if (retry.length > 0) {
    return {
      title: '다시 전화할 사람',
      count: `${retry.length}명`,
      guide: '한 번씩 다 걸었습니다. 안 받은 사람에게 나중에 다시 걸어 주세요.',
    };
  }
  return {
    title: handledCount > 0 ? '지금 걸 전화를 모두 끝냈어요' : '지금은 전화할 사람이 없어요',
    count: null,
    guide: '약 먹을 시간이 지났는데 기록이 없는 사람이 생기면 여기에 나타납니다.',
  };
};

const formatClock = (now: number) => {
  const d = new Date(now);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${fmtTime(now)} 기준`;
};

/** 화면 맨 위: 오늘 할 일과 어디까지 했는지. 막대는 끝난 사람, 안 받은 사람, 남은 사람 순서다. */
export const formatProgress = (queue: CallQueue) => {
  const { now, waiting, retry, handledCount } = queue;
  const parts = [`${handledCount}명 끝`, `${waiting.length}명 남음`];
  if (retry.length > 0) parts.push(`${retry.length}명 안 받음`);

  const tones = [
    ...Array<string>(handledCount).fill('bg-success'),
    ...retry.map(() => 'bg-warn'),
    ...waiting.map(() => 'bg-ink-mute/40'),
  ];
  return {
    ...formatHeadline(queue),
    clock: formatClock(now),
    summary: parts.join(', '),
    segments: tones.map((tone, id) => ({ id, tone })),
  };
};
