import type { AttentionLevel } from '@/features/medication/model/assessment/types';
import { LEVEL_LABEL } from './levelLabels';

const CHIP = {
  URGENT: 'bg-danger-bg text-danger',
  WATCH: 'bg-warn-bg text-warn',
  OK: 'bg-fill text-ink-mute',
  DONE: 'bg-success-bg text-success',
} as const;

/** 레벨을 카드 위의 칩 하나로 보여준다. 낱말은 LEVEL_LABEL에서 온다. */
export const LevelChip = ({ level }: { level: AttentionLevel }) => (
  <span className={`rounded-btn px-2 py-1 text-[13px] font-bold ${CHIP[level]}`}>{LEVEL_LABEL[level]}</span>
);
