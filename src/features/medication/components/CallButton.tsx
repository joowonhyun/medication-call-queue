/** 환자가 모두 가상이라 실제로 걸지 않는다. 진짜 번호가 생기면 이 자리를 tel: 링크로 바꾼다. */
export const CallButton = () => (
  <details className="mt-4">
    <summary className="flex h-13 cursor-pointer list-none items-center justify-center rounded-btn bg-primary-pressed text-[17px] font-bold text-white active:brightness-90 [&::-webkit-details-marker]:hidden">
      전화 걸기
    </summary>
    <p className="mt-2 text-sm font-medium text-ink-sub">
      가상 환자라 실제로 걸리지는 않습니다. 통화했다고 치고 아래에서 결과를 눌러 보세요.
    </p>
  </details>
);
