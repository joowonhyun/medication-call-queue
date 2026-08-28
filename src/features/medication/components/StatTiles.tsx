import type { DashboardStats } from '../model/stats';

// 한 개의 헤드라인 숫자는 차트가 아니라 타일이다 — 값 하나에 축을 붙이지 않는다.
export function StatTiles({ stats }: { stats: DashboardStats }) {
  const tiles = [
    { label: '조치 필요', value: stats.levels.URGENT, unit: '명', tone: 'text-danger' },
    { label: '주의', value: stats.levels.WATCH, unit: '명', tone: 'text-warn' },
    { label: '오늘 처리', value: stats.handled, unit: `/ ${stats.passed}회`, tone: 'text-ink' },
    { label: '복약 처리율', value: (stats.rate * 100).toFixed(1), unit: '%', tone: stats.rate >= 0.9 ? 'text-primary' : 'text-ink' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-card bg-surface p-5 shadow-card">
          <p className="text-[13px] font-medium text-ink-mute">{t.label}</p>
          <p className="mt-2 flex items-baseline gap-1">
            <span className={`text-[28px] font-bold tabular-nums tracking-tight ${t.tone}`}>{t.value}</span>
            <span className="text-[13px] font-medium text-ink-mute">{t.unit}</span>
          </p>
        </div>
      ))}
    </div>
  );
}
