import type { AttentionLevel } from '@/features/medication/model/assessment/types';
import type { DashboardStats } from '@/features/medication/model/stats';

// 값 하나짜리 지표는 차트가 아니라 타일이다.
// 목록이 이미 위험순으로 정렬돼 있어서 "조치 필요만 보기"는 곧 목록 맨 위를 보는 것과 같다.
// 그래서 타일에 필터를 걸지 않았다 — 정렬이 하는 일을 모드로 한 번 더 만들지 않는다.
const TILES = [
  { level: 'URGENT', label: '조치 필요', tone: 'text-danger' },
  { level: 'WATCH', label: '주의', tone: 'text-warn' },
  { level: 'OK', label: '정상', tone: 'text-ink-sub' },
  { level: 'DONE', label: '완료', tone: 'text-success' },
] as const satisfies readonly { level: AttentionLevel; label: string; tone: string }[];

export const StatTiles = ({ stats }: { stats: DashboardStats }) => {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TILES.map(({ level, label, tone }) => (
        <div key={level} className="rounded-card bg-surface p-5 shadow-card">
          <p className="text-[13px] font-medium text-ink-mute">{label}</p>
          <p className="mt-2 flex items-baseline gap-1">
            <span className={`text-[28px] font-bold tabular-nums tracking-tight ${tone}`}>{stats.levels[level]}</span>
            <span className="text-[13px] font-medium text-ink-mute">명</span>
          </p>
        </div>
      ))}
    </div>
  );
}
