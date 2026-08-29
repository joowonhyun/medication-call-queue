import { useState } from 'react';
import { getFailNext, setFailNext } from '@/features/medication/data/fakeApi';

/** 저장 실패를 일부러 만든다 — 롤백이 실제로 도는지 평가자가 직접 볼 수 있어야 한다. */
export const FailureToggle = () => {
  const [armed, setArmed] = useState(getFailNext());

  const toggle = () => {
    setFailNext(!armed);
    setArmed(!armed);
  };

  return (
    <label className="mt-2 flex items-center gap-2 text-[13px] font-medium text-ink-mute">
      <input type="checkbox" className="size-4 accent-primary" checked={armed} onChange={toggle} />
      다음 저장 요청을 실패시키기 (롤백 데모)
    </label>
  );
};
