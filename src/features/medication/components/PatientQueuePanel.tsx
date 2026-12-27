import type { Patient } from '@/features/medication/model/types';
import type { PatientAssessment } from '@/features/medication/model/assessment/types';
import { useIncrementalReveal } from '@/features/medication/hooks/useIncrementalReveal';
import { PatientCard } from './PatientCard';

/** 이 화면의 본체: 현황판이 아니라 처리 대기열이다. 위에서부터 눌러 비운다. */
export const PatientQueuePanel = ({
  patients,
  order,
  assessments,
  followUps,
}: {
  patients: Map<string, Patient>;
  order: string[];
  assessments: Map<string, PatientAssessment>;
  followUps: Map<string, string>;
}) => {
  const { count, remaining, sentinelRef } = useIncrementalReveal(order.length);

  return (
    <section>
      {/* 스크롤이 길어져도 "지금 보는 게 대기열"이라는 사실과 남은 인원이 화면에 남아 있게 한다. */}
      <div className="sticky top-13 z-10 -mx-5 flex items-baseline gap-2 bg-bg/90 px-5 py-2 backdrop-blur-sm">
        <h2 className="text-[15px] font-bold">처리 대기열</h2>
        <span className="text-[13px] font-medium text-ink-mute">위험한 순서대로 {order.length}명</span>
        {remaining > 0 && <span className="ml-auto text-[13px] font-medium text-ink-mute">{count}명 표시 중</span>}
      </div>

      <ul className="mt-3 space-y-3">
        {order.slice(0, count).map((id) => (
          <PatientCard key={id} patient={patients.get(id)!} assessment={assessments.get(id)!} followUp={followUps.get(id)} />
        ))}
      </ul>

      <div ref={sentinelRef} className="h-1" aria-hidden />
      {/* 끝을 알려주지 않으면 "내가 다 본 게 맞나"가 남는다. 3분 안에 끝내야 하는 화면에서 그 의심이 가장 비싸다. */}
      <p className="py-4 text-center text-[13px] font-medium text-ink-mute">
        {remaining > 0 ? `${remaining}명 더 불러오는 중…` : `여기까지입니다 · 담당 환자 ${order.length}명 전부 확인`}
      </p>
    </section>
  );
}
