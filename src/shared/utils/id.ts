// UI에서 만든 로그의 임시 식별자. 서버가 없으므로 프로세스 안에서만 유일하면 된다.
// 생성기가 만든 데모 로그(`log-*`)와 구분되는 것이 이 접두사의 두 번째 역할이다.
// 접두사를 아는 곳은 이 파일 하나여야 해서 판별도 여기서 내보낸다.
const UI_LOG_PREFIX = 'ui-log-';

let seq = 0;
export const nextLogId = () => `${UI_LOG_PREFIX}${++seq}`;

/** 화면에서 만든 기록인가 (= 생성기가 만든 데모 데이터가 아닌가). */
export const isUiLog = (id: string) => id.startsWith(UI_LOG_PREFIX);
