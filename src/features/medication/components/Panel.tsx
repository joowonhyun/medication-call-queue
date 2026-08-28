export const Panel = ({
  title,
  caption,
  children,
  className = '',
}: {
  title: string;
  caption?: string;
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <section className={`min-w-0 rounded-card bg-surface p-5 shadow-card ${className}`}>
      <div className="flex items-baseline gap-2">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {caption && <span className="text-[13px] font-medium text-ink-mute">{caption}</span>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
