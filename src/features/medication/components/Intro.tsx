import type { CallQueue } from '@/features/medication/model/callQueue';
import { formatIntro, type IntroLook } from '@/features/medication/model/formatIntro';
import type { Patient } from '@/features/medication/model/types';

const LOOK: Record<IntroLook, string> = {
  danger: 'font-bold text-danger',
  call: 'font-bold',
  none: 'text-ink-sub',
};

interface IntroProps {
  patients: Patient[];
  queue: CallQueue;
  onStart: () => void;
}

/** 첫 화면. 명단에서 전화할 사람만 골라낸 모습을 그대로 보여 준다. */
export const Intro = ({ patients, queue, onStart }: IntroProps) => {
  const { title, guide, names, groups } = formatIntro(patients, queue);

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-6 pt-6 pb-6 md:justify-center">
      <p className="text-base text-ink-sub">복약 관리 담당자용, 환자는 모두 가상이에요</p>
      <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight text-balance">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-ink-sub">{guide}</p>

      {/* 같은 내용을 아래 목록이 숫자로 말하므로, 화면 낭독기가 이름 36개를 읽지 않게 숨긴다. */}
      <div aria-hidden className="mt-5 grid grid-cols-6 gap-y-2 text-base">
        {names.map(({ id, name, look }) => (
          <span key={id} className={LOOK[look]}>
            {name}
          </span>
        ))}
      </div>

      <ul className="mt-5 border-t border-line">
        {groups.map(({ look, count, text }) => (
          <li key={look} className={`flex gap-4 border-b border-line py-2.5 text-base ${LOOK[look]}`}>
            <span className="w-12 shrink-0">{count}명</span>
            <span>{text}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6 md:mt-0">
        <button type="button" className="h-14 w-full rounded-btn bg-ink text-lg font-semibold text-white active:opacity-80" onClick={onStart}>
          급한 사람부터 전화하기
        </button>
      </div>
    </main>
  );
};
