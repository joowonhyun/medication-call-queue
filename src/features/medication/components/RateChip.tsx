import { formatRate } from '@/shared/utils/format';

/** 처리율을 등급으로 물들인다. 셀 수 없는 비율(null)은 0%가 아니라 '—'. */
export const RateChip = ({ rate }: { rate: number | null }) => {
  if (rate === null) return <span className="text-[13px] font-medium text-ink-mute">—</span>;

  const tone = rate >= 0.9 ? 'bg-success-bg text-success' : rate >= 0.6 ? 'bg-warn-bg text-warn' : 'bg-danger-bg text-danger';
  return <span className={`rounded-btn px-2 py-1 text-[13px] font-bold tabular-nums ${tone}`}>{formatRate(rate)}</span>;
};
