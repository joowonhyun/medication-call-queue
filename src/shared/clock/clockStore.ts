import { create } from 'zustand';

// 이 파일이 앱에서 유일하게 실제 시계를 만지는 곳이다 (초기 앵커 1회).
// 앵커 = 실행일 로컬 09:30 — "출근 전 확인" 시나리오. 이후 시간은 전부 이 스토어에서 나온다.
export const makeAnchor = (base: Date = new Date()) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate(), 9, 30).getTime();

interface ClockState {
  now: number;
  setNow: (ms: number) => void;
  advance: (ms: number) => void;
}

export const useClockStore = create<ClockState>((set) => ({
  now: makeAnchor(),
  setNow: (now) => set({ now }),
  advance: (ms) => set((s) => ({ now: s.now + ms })),
}));
