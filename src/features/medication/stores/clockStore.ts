import { create } from 'zustand';

// 이 파일이 앱에서 유일하게 실제 시계를 만지는 곳이다 (초기 앵커 1회).
// shared가 아니라 feature에 두는 이유: 스토어는 상태이고, 앵커 09:30은 '출근 전 확인'이라는
// 도메인 시나리오다. shared에는 시계를 모르는 순수 계산(shared/clock/time.ts)만 남긴다.
// 앵커 = 실행일 로컬 09:30: "출근 전 확인" 시나리오. 이후 시간은 전부 이 스토어에서 나온다.
export const makeAnchor = (base: Date = new Date()) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate(), 9, 30).getTime();

interface ClockActions {
  setNow: (ms: number) => void;
}

export interface ClockStore {
  now: number;
  base: number; // 앱을 연 시점. 바뀌지 않는다. 데모 기록의 기준일이자 '초기화'가 돌아갈 곳
  actions: ClockActions;
}

// 관심사가 하나뿐이라 슬라이스로 나누지 않는다. 액션을 모으는 규약만 doseStore와 맞춘다.
export const useClockStore = create<ClockStore>((set) => {
  const base = makeAnchor();
  return {
    now: base,
    base,
    actions: {
      setNow: (now) => set({ now }),
    },
  };
});
