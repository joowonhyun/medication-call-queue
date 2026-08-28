'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * 긴 목록을 화면에 들어온 만큼만 붙인다.
 *
 * 36명을 한 번에 그려도 성능은 문제가 없지만, 스크롤이 길어지면 "어디까지 봤는지"가 사라진다.
 * 그래서 가상화(행 높이를 계산해 창만 그리는 방식)가 아니라 점진적 노출을 골랐다 —
 * 행 높이가 카드마다 다르고(슬롯 1~3개), 스크롤 위치가 튀면 오탭이 나기 때문이다.
 *
 * 노출 개수는 상태로 들고 있지 않고 페이지 수에서 파생시킨다. total은 정렬 스냅샷이
 * 뜬 뒤에야 채워지는데, 개수를 상태 초기값으로 잡으면 "0명" 시점에 굳어버린다.
 * IntersectionObserver가 없는 환경(테스트·구형 브라우저)에서는 전부 노출한다.
 */
export const useIncrementalReveal = (total: number, step = 8) => {
  const [pages, setPages] = useState(1);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const count = Math.min(pages * step, total);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || count >= total) return;

    if (typeof IntersectionObserver === 'undefined') {
      // oxlint-disable-next-line react/set-state-in-effect -- 관찰자가 없는 환경의 폴백. 전부 노출한다
      setPages(Math.ceil(total / step));
      return;
    }

    // rootMargin: 바닥에 닿기 전에 미리 붙여 스크롤이 끊기지 않게 한다.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setPages((p) => p + 1);
      },
      { rootMargin: '400px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [count, total, step]);

  return { count, remaining: total - count, sentinelRef };
}
