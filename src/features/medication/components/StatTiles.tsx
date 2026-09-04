import type { AttentionLevel } from '@/features/medication/model/assessment/types';
import type { DashboardStats } from '@/features/medication/model/stats';
import { LEVEL_LABEL } from './levelLabels';

// 값 하나짜리 지표는 차트가 아니라 타일이다.
// 목록이 이미 위험순으로 정렬돼 있어서 "조치 필요만 보기"는 곧 목록 맨 위를 보는 것과 같다.
// 그래서 타일에 필터를 걸지 않았다. 정렬이 하는 일을 모드로 한 번 더 만들지 않는다.
// 라벨은 여기서 정하지 않는다. 카드 칩과 같은 말이어야 해서 LEVEL_LABEL에서 온다.
const TILES = [
  { level: 'URGENT', tone: 'text-danger' },
  { level: 'WATCH', tone: 'text-warn' },
  { level: 'OK', tone: 'text-ink-sub' },
  { level: 'DONE', tone: 'text-success' },
] as const satisfies readonly { level: AttentionLevel; tone: string }[];

export const StatTiles = ({ stats }: { stats: DashboardStats }) => {
  return (
    <div className="grid grid-cols-4 gap-2 lg:gap-3">
      {TILES.map(({ level, tone }) => (
        <div key={level} className="rounded-card bg-surface px-2 py-3 shadow-card">
          <p className="text-[13px] font-medium text-ink-mute">{LEVEL_LABEL[level]}</p>
          <p className="mt-1 flex items-baseline gap-0.5">
            <span className={`text-[22px] font-bold tabular-nums tracking-tight ${tone}`}>{stats.levels[level]}</span>
            <span className="text-[13px] font-medium text-ink-mute">명</span>
          </p>
        </div>
      ))}
    </div>
  );
}
