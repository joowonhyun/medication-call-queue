// UI에서 만든 로그의 임시 식별자. 서버가 없으므로 프로세스 안에서만 유일하면 된다.
let seq = 0;
export const nextLogId = () => `ui-log-${++seq}`;
