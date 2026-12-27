import type { AdhdDetail, PainkillerDetail } from '@/features/medication/model/assessment/types';
import { buildDoseTimeline, type PointLook } from '@/features/medication/model/doseTimeline';

// 색만으로 말하지 않는다. 먹은 것은 채운 점, 기록이 없거나 아직인 것은 빈 점이다.
const POINT_STYLE = {
  taken: { dot: 'border-ink bg-ink', time: 'font-bold' },
  tooSoon: { dot: 'border-danger bg-danger', time: 'font-bold text-danger' },
  missed: { dot: 'border-danger bg-surface', time: 'font-bold text-danger' },
  open: { dot: 'border-ink-mute bg-surface', time: 'font-medium text-ink-sub' },
} as const satisfies Record<PointLook, { dot: string; time: string }>;

/** 오늘 약을 먹은 시각과 지금을 한 줄에 놓는다. 점 사이가 좁으면 너무 자주 먹은 것이다. */
export const DoseTimeline = ({ detail, now }: { detail: AdhdDetail | PainkillerDetail; now: number }) => {
  const timeline = buildDoseTimeline(detail, now);
  if (!timeline) return null;

  return (
    <div className="relative mx-5 mt-6 h-16 text-sm leading-none">
      <span className="absolute -inset-x-1 top-[27px] h-1 rounded-full bg-line" />
      <div aria-hidden className="absolute top-0 -translate-x-1/2" style={{ left: `${timeline.nowPercent}%` }}>
        <span className="font-semibold">지금</span>
        <span className="absolute top-[18px] left-1/2 h-[22px] w-0.5 -translate-x-1/2 bg-ink" />
      </div>
      <ol aria-label="오늘 약">
        {timeline.points.map(({ id, time, text, look, percent, segment }) => (
          <li key={id}>
            {segment && (
              <span className="absolute top-[27px] h-1 bg-danger" style={{ left: `${segment.left}%`, width: `${segment.width}%` }} />
            )}
            <span
              className={`absolute top-5 z-10 size-[18px] -translate-x-1/2 rounded-full border-3 ${POINT_STYLE[look].dot}`}
              style={{ left: `${percent}%` }}
            />
            <span className={`absolute top-[46px] -translate-x-1/2 ${POINT_STYLE[look].time}`} style={{ left: `${percent}%` }}>
              {time} <span className="sr-only">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
};
