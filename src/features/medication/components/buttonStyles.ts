// 처리 버튼은 40~60대 사용자가 이동 중에 한 손으로 누른다 — 높이 48px 고정.
// 색은 장식이 아니라 동작의 성격이다:
//   파랑(채움) = 복약을 확인해 항목을 닫는 기본 동작
//   회색       = 중립적 처리(사유 있는 건너뜀·취소)
//   주황(연함) = 항목이 닫히지 않는 시도 기록(연락 안 됨)
//   빨강(연함) = 이미 벌어진 위반을 인지해 큐에서만 내리는 확인함
//   빨강(채움) = 위험을 알고도 강행하는 기록 — 화면에서 유일하게 확인을 거치는 동작
const BASE = 'h-12 rounded-btn text-[15px] font-semibold whitespace-nowrap transition-colors';

export const BTN_PRIMARY = `${BASE} bg-primary text-white active:bg-primary-pressed`;
export const BTN_NEUTRAL = `${BASE} border border-line bg-surface text-ink-sub active:bg-fill`;
export const BTN_ATTEMPT = `${BASE} bg-warn-bg text-warn active:brightness-95`;
export const BTN_ACK = `${BASE} bg-danger-bg text-danger active:brightness-95`;
export const BTN_DANGER = `${BASE} bg-danger text-white active:brightness-95`;
