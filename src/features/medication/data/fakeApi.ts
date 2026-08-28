// 외부 API 금지 제약 → 지연 + 실패 주입만 흉내내는 가짜 서버.
export const LATENCY_MS = 400;

let failNext = false;
export const setFailNext = (v: boolean) => { failNext = v; };
export const getFailNext = () => failNext;

const respond = (): Promise<void> =>
  new Promise((resolve, reject) =>
    setTimeout(() => {
      if (failNext) {
        failNext = false;
        reject(new Error('NETWORK_FAIL'));
      } else {
        resolve();
      }
    }, LATENCY_MS),
  );

export const recordDose = (_log: unknown) => respond();
export const deleteDose = (_id: string) => respond();
