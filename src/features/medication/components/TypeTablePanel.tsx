import type { DashboardStats } from '@/features/medication/model/stats';
import { formatRate } from '@/shared/utils/format';
import { LEVEL_LABEL } from './levelLabels';
import { Panel } from './Panel';
import { RateChip } from './RateChip';

export const TypeTablePanel = ({ stats }: { stats: DashboardStats }) => {
  return (
    <Panel
      title="유형별 현황"
      caption={`오늘 ${stats.handled}/${stats.passed}회 처리 · ${formatRate(stats.rate)}`}
      collapsible
    >
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-ink-mute">
              <th className="px-1 pb-2 font-medium">유형</th>
              <th className="px-1 pb-2 text-right font-medium">인원</th>
              <th className="px-1 pb-2 text-right font-medium">{LEVEL_LABEL.URGENT}</th>
              <th className="px-1 pb-2 text-right font-medium">{LEVEL_LABEL.WATCH}</th>
              <th className="px-1 pb-2 text-right font-medium">{LEVEL_LABEL.OK}</th>
              <th className="px-1 pb-2 text-right font-medium">{LEVEL_LABEL.DONE}</th>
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
                <td className="px-1 py-3 text-right">
                  <RateChip rate={r.rate} />
                </td>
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
