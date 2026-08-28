// 비율은 화면 여러 곳(타일·표·칩)에서 같은 모양으로 나와야 한다.
// 정해진 도즈가 없어 비율을 셀 수 없는 경우(PRN)는 0%가 아니라 '—'다.
export const formatRate = (rate: number | null) => (rate === null ? '—' : `${(rate * 100).toFixed(1)}%`);

export const formatRateValue = (rate: number | null) => (rate === null ? '—' : (rate * 100).toFixed(1));
