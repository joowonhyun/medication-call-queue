import { memo } from 'react';
import type { Patient } from '@/features/medication/model/types';
import type { PatientAssessment } from '@/features/medication/model/assessment/types';
import { useDoseRecorder } from '@/features/medication/hooks/useDoseRecorder';
import { AdhdSlotList } from './AdhdSlotList';
import { LevelChip } from './LevelChip';
import { PainkillerActions } from './PainkillerActions';

// 카드 면은 전부 흰색이다. 상태는 카드 색이 아니라 칩과 왼쪽 액센트로 말한다.
// 36명 중 6명이 문제일 때 색 면적을 넓히면 나머지가 안 보인다.
const LEVEL_ACCENT = {
  URGENT: 'before:bg-danger',
  WATCH: 'before:bg-warn',
  OK: 'before:bg-transparent',
  DONE: 'before:bg-transparent',
} as const;

interface PatientCardProps {
  patient: Patient;
  assessment: PatientAssessment;
  followUp?: string; // 연락한 다음 약의 결과. 아직 알 수 없으면 없다
}

const PatientCardView = ({ patient, assessment, followUp }: PatientCardProps) => {
  const { record } = useDoseRecorder(patient);

  return (
    <li
      className={`relative overflow-hidden rounded-card bg-surface p-5 shadow-card before:absolute before:inset-y-0 before:left-0 before:w-1 before:content-[''] ${LEVEL_ACCENT[assessment.level]}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-[17px] font-bold">{patient.name}</span>
        <span className="text-sm font-medium text-ink-mute">{patient.age}세</span>
        <span
          className={`ml-auto rounded-btn px-2 py-1 text-xs font-bold ${patient.type === 'ADHD' ? 'bg-primary-bg text-primary' : 'bg-fill text-ink-sub'}`}
        >
          {patient.type === 'ADHD' ? 'ADHD' : '진통제'}
        </span>
      </div>

      <p className="mt-1 text-sm font-medium text-ink-mute">{patient.medName}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <LevelChip level={assessment.level} />
        {assessment.reasons.length > 0 && (
          <span className="text-[15px] font-medium text-ink-sub">{assessment.reasons.join(' · ')}</span>
        )}
      </div>

      {assessment.detail.kind === 'ADHD' ? (
        <AdhdSlotList detail={assessment.detail} record={record} />
      ) : (
        <PainkillerActions detail={assessment.detail} isUrgent={assessment.level === 'URGENT'} record={record} />
      )}

      {followUp && <p className="mt-3 text-[13px] font-medium text-balance break-keep text-ink-sub">{followUp}</p>}
    </li>
  );
};

export const PatientCard = memo(PatientCardView);
