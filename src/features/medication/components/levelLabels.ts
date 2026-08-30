import type { AttentionLevel } from '@/features/medication/model/assessment/types';

/**
 * 레벨을 사람이 읽는 한 낱말로 바꾸는 유일한 곳.
 * 카드 칩(LevelChip) · 요약 타일(StatTiles) · 유형별 표(TypeTablePanel)가 같은 말을 써야 한다.
 * 각자 적어 두면 레벨 하나를 고칠 때 세 화면의 문구가 갈라진다.
 * (buttonStyles와 같은 이유로 컴포넌트 파일 밖에 둔다.)
 */
export const LEVEL_LABEL = {
  URGENT: '조치 필요',
  WATCH: '주의',
  OK: '정상',
  DONE: '완료',
} as const satisfies Record<AttentionLevel, string>;
