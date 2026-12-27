// 결과 버튼은 40~60대 사용자가 이동 중에 한 손으로 누른다. 높이 52px 고정.
const BTN_BASE = 'h-13 rounded-btn text-base font-semibold whitespace-nowrap active:brightness-90';

export const BTN = `${BTN_BASE} bg-fill`;

// 채운 빨강은 간격이 안 된 복용을 알고도 기록하는 버튼 하나에만 쓴다.
export const BTN_WARNING = `${BTN_BASE} bg-danger text-white`;
