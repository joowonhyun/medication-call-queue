/**
 * collapsible이면 제목과 요약(caption)은 그대로 보이고 본문만 접힌다.
 * 390px에서 집계 표가 첫 화면 세로를 다 먹으면 이 화면의 논지(큐)가 화면 밖으로 밀린다.
 * 한 줄 요약까지가 첫 화면의 몫이고, 표는 원할 때 편다.
 */
export const Panel = ({
  title,
  caption,
  children,
  className = '',
  collapsible = false,
}: {
  title: string;
  caption?: string;
  children: React.ReactNode;
  className?: string;
  collapsible?: boolean;
}) => {
  const head = (
    <div className="flex items-baseline gap-2">
      <h2 className="text-[15px] font-bold">{title}</h2>
      {caption && <span className="text-[13px] font-medium text-ink-mute">{caption}</span>}
    </div>
  );
  const surface = `min-w-0 rounded-card bg-surface p-5 shadow-card ${className}`;

  if (!collapsible) {
    return (
      <section className={surface}>
        {head}
        <div className="mt-4">{children}</div>
      </section>
    );
  }

  return (
    <details className={`group ${surface}`}>
      <summary className="flex cursor-pointer list-none items-baseline gap-2 [&::-webkit-details-marker]:hidden">
        {head}
        <span className="ml-auto shrink-0 text-[13px] font-bold text-primary">
          <span className="group-open:hidden">펼치기</span>
          <span className="hidden group-open:inline">접기</span>
        </span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
