import type { DoseLog } from '@/features/medication/model/types';
import { startOfDay } from '@/shared/clock/time';
import { isUiLog } from '@/shared/utils/id';
import { generateLogs } from './mockLogs';
import { generatePatients } from './mockPatients';

/**
 * 데모 데이터셋. 담당 명단은 고정이고, 기록은 '보고 있는 날'에 맞춰 다시 만든다.
 * 기록은 앵커 상대 오프셋으로 생성되므로(D7), 가상 시간을 다른 날로 옮기면
 * 그 날의 기록도 함께 다시 만들어야 화면이 성립한다.
 */
export const demoPatients = generatePatients();

export const demoLogs = (now: number, base: number) => generateLogs(demoPatients, now, base);

const isSameDose = (a: DoseLog, b: DoseLog) =>
  a.patientId === b.patientId && a.slotTime === b.slotTime && startOfDay(a.at) === startOfDay(b.at);

/**
 * 화면의 기록(current)에서 데모 기록만 새로 만든 것(demo)으로 갈아끼운다.
 * - 담당자가 화면에서 남긴 기록은 남긴다. 지우면 하루 갔다 돌아왔을 때 방금 한 일이 사라져 버그로 보인다.
 * - 담당자가 닫은 슬롯에는 데모 기록을 넣지 않는다. 연락 안 됨은 슬롯을 닫지 않으므로 가리지 않는다 (D9).
 * - 시각 순으로 놓는다. 진통제의 '확인함 이후 새 복용'은 배열 순서로 판정하므로(D10), 이어 붙이기만 하면
 *   확인함 뒤에 생긴 위반이 앞에 놓여 이미 확인된 것으로 읽힌다. 같은 시각끼리는 남긴 순서가 유지된다.
 */
export const mergeLogs = (demo: DoseLog[], current: DoseLog[]): DoseLog[] => {
  const mine = current.filter((l) => isUiLog(l.id));
  const closed = mine.filter((l) => l.slotTime && l.status !== 'UNREACHED');
  const open = demo.filter((l) => !closed.some((c) => isSameDose(c, l)));
  return [...open, ...mine].sort((a, b) => a.at - b.at);
};
