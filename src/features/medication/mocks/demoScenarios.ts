import type { DoseLog, PainkillerPatient } from '@/features/medication/model/types';
import { slotToMs } from '@/shared/clock/time';

/** 아직 id가 없는 데모 기록. id는 생성기가 마지막에 한 번에 붙인다. */
export type DraftLog = Omit<DoseLog, 'id'>;

/**
 * 데모에 반드시 있어야 하는 케이스를 시드와 무관하게 보장한다.
 * 난수에 맡기면 "간격 미달 환자가 오늘은 없는" 화면이 나와 핵심 판정을 보여주지 못한다.
 */
export const applyDemoScenarios = (logs: DraftLog[], prnPatients: PainkillerPatient[], dayStart: number) => {
  const clear = (id: string) => {
    for (let i = logs.length - 1; i >= 0; i--) if (logs[i].patientId === id) logs.splice(i, 1);
  };
  const push = (l: DraftLog) => logs.push(l);

  if (prnPatients[0]) {
    // 간격 미달: 06:00 + 08:00 (간격 2h)
    clear(prnPatients[0].id);
    push({ patientId: prnPatients[0].id, status: 'TAKEN', at: slotToMs(dayStart, '06:00'), source: 'PATIENT' });
    push({ patientId: prnPatients[0].id, status: 'TAKEN', at: slotToMs(dayStart, '08:00'), source: 'PATIENT' });
  }
  if (prnPatients[1]) {
    // 한도 초과: 3회
    clear(prnPatients[1].id);
    push({ patientId: prnPatients[1].id, status: 'TAKEN', at: slotToMs(dayStart, '06:00'), source: 'PATIENT' });
    push({ patientId: prnPatients[1].id, status: 'TAKEN', at: slotToMs(dayStart, '07:30'), source: 'PATIENT' });
    push({ patientId: prnPatients[1].id, status: 'TAKEN', at: slotToMs(dayStart, '09:00'), source: 'CAREGIVER' });
  }
};
