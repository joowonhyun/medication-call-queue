import type { SlotStatus } from '../model/assessment';
import { SLOT_SERIES, type DashboardStats } from '../model/stats';
import { formatRate } from '@/shared/utils/format';
import { Panel } from './Panel';

// 색은 상태색이다(카테고리 아님). 복용=파랑/확인 필요=빨강/복용 시간=주황 조합은
// 색각 이상(deutan·tritan)에서도 구분되는 것을 검증하고 골랐고, 어느 경우든
// 범례·건수 라벨이 함께 붙어 색만으로 의미를 전달하지 않는다.
const FILL: Record<SlotStatus, string> = {
  TAKEN: 'bg-primary',
  SKIPPED: 'bg-ink-mute',
  UNVERIFIED: 'bg-danger',
  DUE: 'bg-warn',
  UPCOMING: 'bg-line',
};

const LABEL: Record<SlotStatus, string> = {
  TAKEN: '복용',
  SKIPPED: '건너뜀',
  UNVERIFIED: '확인 필요',
  DUE: '복용 시간',
  UPCOMING: '예정',
};

export function SlotChartPanel({ stats }: { stats: DashboardStats }) {
  const totals = SLOT_SERIES.map((s) => ({
    status: s,
    n: stats.bars.reduce((sum, bar) => sum + bar.counts[s], 0),
  })).filter((t) => t.n > 0);

  return (
    <Panel title="시간대별 복약 현황" caption={`오늘 ${stats.handled}/${stats.passed}회 처리 · ${formatRate(stats.rate)}`}>
      <ul className="space-y-4">
        {stats.bars.map((bar) => (
          <li key={bar.time}>
            <div className="flex items-baseline gap-2">
              <span className="text-[13px] font-bold tabular-nums">{bar.time}</span>
              <span className="ml-auto text-[13px] font-medium text-ink-mute">
                {bar.counts.TAKEN + bar.counts.SKIPPED}/{bar.total}명 처리
              </span>
            </div>
            <div className="mt-1.5 flex h-3.5 gap-0.5">
              {SLOT_SERIES.filter((s) => bar.counts[s] > 0).map((s) => (
                <div
                  key={s}
                  title={`${bar.time} ${LABEL[s]} ${bar.counts[s]}명`}
                  style={{ flexGrow: bar.counts[s] }}
                  className={`${FILL[s]} first:rounded-l-[4px] last:rounded-r-[4px]`}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>

      <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
        {totals.map(({ status, n }) => (
          <li key={status} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-[3px] ${FILL[status]}`} aria-hidden />
            <span className="text-[13px] font-medium text-ink-sub">{LABEL[status]}</span>
            <span className="text-[13px] font-bold tabular-nums text-ink">{n}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
