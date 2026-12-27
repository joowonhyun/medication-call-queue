// 결과 버튼은 40~60대 사용자가 이동 중에 한 손으로 누른다. 높이 48px 고정.
// 결과 버튼끼리는 색으로 권하지 않는다. 무엇이 맞는지는 통화한 사람이 안다.
// 빨강은 간격이 안 된 복용을 알고도 기록하는 버튼 하나에만 쓴다.
const BASE = 'h-12 rounded-btn text-[15px] font-semibold whitespace-nowrap transition-colors';

export const BTN_NEUTRAL = `${BASE} border border-line bg-surface text-ink active:bg-fill`;
export const BTN_DANGER = `${BASE} bg-danger text-white active:brightness-95`;
