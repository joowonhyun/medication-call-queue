import type { AttentionLevel } from '@/features/medication/model/assessment';

const CHIP = {
  URGENT: 'bg-danger-bg text-danger',
  WATCH: 'bg-warn-bg text-warn',
  OK: 'bg-fill text-ink-mute',
  DONE: 'bg-success-bg text-success',
} as const;

const LABEL = { URGENT: '조치 필요', WATCH: '주의', OK: '정상', DONE: '완료' } as const;

export const LEVEL_LABEL = LABEL;

/** 레벨을 사람이 읽는 한 낱말로 바꾸는 유일한 곳. */
export const LevelChip = ({ level }: { level: AttentionLevel }) => (
  <span className={`rounded-btn px-2 py-1 text-[13px] font-bold ${CHIP[level]}`}>{LABEL[level]}</span>
);
