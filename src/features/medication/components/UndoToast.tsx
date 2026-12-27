import { useRecordNotice } from '@/features/medication/hooks/useRecordNotice';
import type { Patient } from '@/features/medication/model/types';

export const UndoToast = ({ patients }: { patients: Patient[] }) => {
  const notice = useRecordNotice(patients);
  if (!notice) return null;

  return (
    <div
      role={notice.isError ? 'alert' : 'status'}
      className="fixed inset-x-5 bottom-5 z-20 mx-auto flex max-w-md items-center gap-3 rounded-card bg-ink py-2 pr-2 pl-5 text-white shadow-card"
    >
      <span className="text-[15px] font-medium">{notice.message}</span>
      <button type="button" className="ml-auto h-11 shrink-0 px-3 text-[15px] font-bold text-[#7ab4ff]" onClick={notice.act}>
        {notice.actionLabel}
      </button>
    </div>
  );
};
