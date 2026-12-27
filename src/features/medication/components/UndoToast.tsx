import { useRecordNotice } from '@/features/medication/hooks/useRecordNotice';
import type { Patient } from '@/features/medication/model/types';

export const UndoToast = ({ patients }: { patients: Patient[] }) => {
  const notice = useRecordNotice(patients);
  if (!notice) return null;

  return (
    <div
      role={notice.isError ? 'alert' : 'status'}
      className="fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-md items-center gap-3 rounded-btn bg-ink py-1.5 pr-2 pl-5 text-white"
    >
      <span className="text-base font-medium">{notice.message}</span>
      <button type="button" className="ml-auto h-11 shrink-0 px-3 text-base font-bold underline underline-offset-4" onClick={notice.act}>
        {notice.actionLabel}
      </button>
    </div>
  );
};
