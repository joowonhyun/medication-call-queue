export type DoseSource = 'PATIENT' | 'CAREGIVER';

export interface DoseLog {
  id: string;
  patientId: string;
  // UNREACHED = ADHD 슬롯 연락 안 됨 (slotTime 필수, 항목을 닫지 않는다, D9)
  // ACK = PRN 위반 확인함 (slotTime 없음, D10)
  status: 'TAKEN' | 'SKIPPED' | 'UNREACHED' | 'ACK';
  // epoch ms. TAKEN은 복용 시각, 그 외는 처리 시각.
  // 단 ALREADY_TAKEN은 실제 복용 시각을 모르므로 처리 시각이다. 화면에 복용 시각으로 쓰지 않는다.
  at: number;
  source: DoseSource; // 환자 본인 기록 vs 담당자 대리 기록 (D4)
  slotTime?: string; // ADHD 전용: 'HH:mm' 슬롯 식별자
  skipReason?: string; // SKIPPED 전용
  contactOutcome?: ContactOutcome; // 확인 필요 슬롯을 TAKEN으로 닫을 때만
}

/** 연락이 복용을 만들었는가, 이미 먹었는데 기록만 빠졌는가. 섞이면 개입의 효과를 볼 수 없다. */
export type ContactOutcome = 'TAKEN_ON_CALL' | 'ALREADY_TAKEN';

interface PatientBase {
  id: string;
  name: string; // 가상 이름 (조합 생성)
  age: number;
  medName: string;
}

export interface AdhdPatient extends PatientBase {
  type: 'ADHD';
  slots: string[]; // 'HH:mm' 오름차순
}

export interface PainkillerPatient extends PatientBase {
  type: 'PAINKILLER'; // PRN: 필요시 복용
  minIntervalHours: number;
  maxDailyDoses: number;
}

export type Patient = AdhdPatient | PainkillerPatient;

export const SKIP_REASONS = ['몸이 안 좋음', '외출 중', '약이 없음'] as const;
