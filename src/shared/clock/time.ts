// 시간 계산은 상태를 모른다. 스토어와 분리해 두면 판정 로직이 시계를 몰라도 테스트된다.
// 실제 시계(new Date())를 만지는 곳은 clockStore 하나뿐이다.
//
// 모든 계산은 '로컬 달력' 기준으로 한다. 하루를 86,400,000ms로 더하면
// 서머타임 전환일(23시간·25시간)에 한 시간씩 밀려, 08:00 슬롯이 09:00으로 표시된다.
// 어느 시간대에서 열어도 화면이 성립해야 하므로 밀리초가 아니라 날짜 성분으로 계산한다.

export const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** 다음 날 0시. 판정 창(오늘)의 끝을 여기서 잡는다. */
export const startOfNextDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
};

/** 같은 로컬 시각을 유지한 채 날짜만 옮긴다 (전환일에도 09:30은 09:30). */
export const addDays = (ms: number, days: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, d.getHours(), d.getMinutes(), d.getSeconds()).getTime();
};

/** 달력으로 며칠 떨어졌나. 23시간, 25시간짜리 하루도 하루로 세도록 반올림한다. */
export const diffDays = (ms: number, base: number) => Math.round((startOfDay(ms) - startOfDay(base)) / 86_400_000);

/** 'HH:mm' 슬롯을 그 날짜의 로컬 시각으로 옮긴다. */
export const slotToMs = (dayStart: number, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(dayStart);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
};

/** 5,400,000 → '1시간 30분'. 1분보다 짧으면 '0분'이다. 줄이 바뀌어도 갈라지지 않게 줄바꿈 없는 공백으로 잇는다. */
export const fmtDuration = (ms: number) => {
  const minutes = Math.floor(ms / 60_000);
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간\u00a0${m}분`;
};

export const fmtTime = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
