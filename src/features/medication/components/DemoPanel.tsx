import { FailureToggle } from './FailureToggle';
import { TimeControls } from './TimeControls';

/** 평가용 조작부. 제품 화면이 아니라 데모 장치라는 게 보이도록 하단에 따로 둔다. */
export const DemoPanel = () => (
  <footer className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-md rounded-t-card bg-surface px-5 pt-3 pb-4 shadow-[0_-2px_8px_rgba(0,0,0,0.06)]">
    <TimeControls />
    <FailureToggle />
  </footer>
);
