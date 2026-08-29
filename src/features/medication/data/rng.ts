/**
 * mulberry32 — 시드 고정 PRNG.
 * Math.random을 쓰면 새로고침마다 화면이 달라져 "며칠 뒤 다시 열어도 같은 화면"이 깨진다.
 */
export const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
