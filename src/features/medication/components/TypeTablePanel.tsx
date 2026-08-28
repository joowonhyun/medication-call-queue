import type { DashboardStats } from '@/features/medication/model/stats';
import { formatRate } from '@/shared/utils/format';
import { Panel } from './Panel';

const rateChip = (rate: number | null) => {
  if (rate === null) return <span className="text-[13px] font-medium text-ink-mute">—</span>;
  const tone = rate >= 0.9 ? 'bg-success-bg text-success' : rate >= 0.6 ? 'bg-warn-bg text-warn' : 'bg-danger-bg text-danger';
  return <span className={`rounded-btn px-2 py-1 text-[13px] font-bold tabular-nums ${tone}`}>{(rate * 100).toFixed(1)}%</span>;
};

export const TypeTablePanel = ({ stats }: { stats: DashboardStats }) => {
  return (
    <Panel title="유형별 현황" caption={`오늘 ${stats.handled}/${stats.passed}회 처리 · ${formatRate(stats.rate)}`}>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-ink-mute">
              <th className="px-1 pb-2 font-medium">유형</th>
              <th className="px-1 pb-2 text-right font-medium">인원</th>
              <th className="px-1 pb-2 text-right font-medium">조치 필요</th>
              <th className="px-1 pb-2 text-right font-medium">주의</th>
              <th className="px-1 pb-2 text-right font-medium">정상</th>
              <th className="px-1 pb-2 text-right font-medium">완료</th>
              <th className="px-1 pb-2 text-right font-medium">처리율</th>
            </tr>
          </thead>
          <tbody>
            {stats.rows.map((r) => (
              <tr key={r.type} className="border-b border-line last:border-0">
                <td className="px-1 py-3 font-bold">{r.label}</td>
                <td className="px-1 py-3 text-right font-medium tabular-nums">{r.patients}</td>
                <td className={`px-1 py-3 text-right font-bold tabular-nums ${r.urgent > 0 ? 'text-danger' : 'text-ink-mute'}`}>{r.urgent}</td>
                <td className={`px-1 py-3 text-right font-bold tabular-nums ${r.watch > 0 ? 'text-warn' : 'text-ink-mute'}`}>{r.watch}</td>
                <td className="px-1 py-3 text-right font-medium tabular-nums text-ink-sub">{r.ok}</td>
                <td className="px-1 py-3 text-right font-medium tabular-nums text-ink-sub">{r.done}</td>
                <td className="px-1 py-3 text-right">{rateChip(r.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-[13px] font-medium text-ink-mute">
        유형마다 위험 방향이 다릅니다. 정해진 도즈가 없어 처리율을 세지 않습니다. 오늘 복용 {stats.prnDoses}회 중 간격·한도 위반{' '}
        <span className={stats.prnViolations > 0 ? 'font-bold text-danger' : ''}>{stats.prnViolations}건</span>.
      </p>
    </Panel>
  );
}
