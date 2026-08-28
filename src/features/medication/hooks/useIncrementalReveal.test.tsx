import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { useIncrementalReveal } from './useIncrementalReveal';

let triggers: (() => void)[] = [];

class FakeObserver {
  constructor(private cb: IntersectionObserverCallback) {
    triggers.push(() => this.cb([{ isIntersecting: true }] as IntersectionObserverEntry[], this as never));
  }
  observe() {}
  disconnect() {}
}

const Harness = ({ total, step }: { total: number; step?: number }) => {
  const { count, remaining, sentinelRef } = useIncrementalReveal(total, step);
  return (
    <div>
      <span data-testid="count">{count}</span>
      <span data-testid="remaining">{remaining}</span>
      <div ref={sentinelRef} />
    </div>
  );
}

const count = () => Number(screen.getByTestId('count').textContent);
const remaining = () => Number(screen.getByTestId('remaining').textContent);

beforeEach(() => {
  triggers = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});
afterEach(() => vi.unstubAllGlobals());

describe('useIncrementalReveal', () => {
  it('처음에는 step 만큼만 노출하고, 바닥이 보일 때마다 이어 붙인다', () => {
    render(<Harness total={36} step={8} />);
    expect(count()).toBe(8);
    expect(remaining()).toBe(28);

    act(() => triggers.at(-1)!());
    expect(count()).toBe(16);

    act(() => triggers.at(-1)!());
    expect(count()).toBe(24);
  });

  it('총 개수를 넘겨 노출하지 않는다', () => {
    render(<Harness total={10} step={8} />);
    act(() => triggers.at(-1)!());
    expect(count()).toBe(10);
    expect(remaining()).toBe(0);
    expect(triggers).toHaveLength(1); // 다 노출되면 더 관찰하지 않는다
  });

  it('IntersectionObserver가 없는 환경에서는 전부 노출한다', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<Harness total={36} step={8} />);
    expect(count()).toBe(36);
  });
});
