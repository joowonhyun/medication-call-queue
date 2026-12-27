import { FailureToggle } from './FailureToggle';
import { TimeControls } from './TimeControls';

/** 평가용 조작부. 담당자가 쓰는 화면이 아니므로 맨 아래에 접어 둔다. */
export const DemoPanel = () => (
  <details className="rounded-card border border-line px-4 py-3">
    <summary className="cursor-pointer text-sm font-bold text-ink-sub">데모 도구: 시간 옮기기, 저장 실패시키기</summary>
    <div className="mt-3">
      <TimeControls />
      <FailureToggle />
    </div>
  </details>
);
