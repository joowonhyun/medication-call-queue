// 외부 API 금지 제약 → 지연 + 실패 주입만 흉내내는 가짜 서버.
// 실패 여부는 스토어가 정해서 넘긴다. 여기에 플래그를 들고 있으면 화면의 체크박스와
// 두 개의 진실이 생겨, 한 번 실패한 뒤 체크는 켜져 있는데 다음 저장은 성공한다.
export const LATENCY_MS = 400;

const respond = (fail: boolean): Promise<void> =>
  new Promise((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error('NETWORK_FAIL')) : resolve()), LATENCY_MS),
  );

export const recordDose = (_log: unknown, fail = false) => respond(fail);
export const deleteDose = (_id: string, fail = false) => respond(fail);
