import { useDoseStore } from '@/features/medication/stores/doseStore';

/**
 * 저장 실패를 일부러 만든다. 롤백이 실제로 도는지 화면에서 직접 볼 수 있어야 한다.
 * 실패는 일회용이라 한 번 쓰이면 스토어에서 꺼지고, 체크도 함께 풀린다.
 */
export const FailureToggle = () => {
  const failNext = useDoseStore((s) => s.failNext);
  const setFailNext = useDoseStore((s) => s.actions.setFailNext);

  return (
    <label className="mt-2 flex items-center gap-2 text-[13px] font-medium text-ink-mute">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={failNext}
        onChange={(e) => setFailNext(e.target.checked)}
      />
      다음 저장 요청을 실패시키기 (롤백 데모)
    </label>
  );
};
