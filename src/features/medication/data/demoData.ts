import { generateLogs } from './mockLogs';
import { generatePatients } from './mockPatients';

/**
 * 데모 데이터셋. 담당 명단은 고정이고, 기록은 '보고 있는 날'에 맞춰 다시 만든다.
 * 기록은 앵커 상대 오프셋으로 생성되므로(D7), 가상 시간을 다른 날로 옮기면
 * 그 날의 기록도 함께 다시 만들어야 화면이 성립한다.
 */
export const demoPatients = generatePatients();

export const demoLogs = (now: number) => generateLogs(demoPatients, now);
