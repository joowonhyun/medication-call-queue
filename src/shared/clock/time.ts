// 시간 계산은 상태를 모른다 — 스토어와 분리해 두면 판정 로직이 시계를 몰라도 테스트된다.
// 실제 시계(new Date())를 만지는 곳은 clockStore 하나뿐이다.

export const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const slotToMs = (dayStart: number, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return dayStart + (h * 60 + m) * 60_000;
};

export const fmtTime = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
