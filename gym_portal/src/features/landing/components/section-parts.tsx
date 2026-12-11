// Small building blocks shared by the landing page sections.

export const sectionSpacing = 'py-20 sm:py-24 lg:py-28';

export function SectionHeader({
  id,
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
}) {
  const centered = align === 'center';
  // Coloured uppercase eyebrow over a condensed uppercase title (Oswald), per the inspiration.
  return (
    <div className={centered ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      <p className="text-brand-400 text-sm font-bold tracking-[0.12em] uppercase">{eyebrow}</p>
      <h2
        id={id}
        className="font-heading mt-3 text-[2.25rem] leading-[1.08] font-semibold tracking-[0.01em] text-balance text-white uppercase sm:text-5xl lg:text-[3.25rem]"
      >
        {title}
      </h2>
      {description && (
        <p className="mt-5 text-base leading-relaxed text-pretty text-white/60 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  // Squared notice with a green edge, used where live listings have nothing to show yet.
  return (
    <div className="border-l-brand-400 flex flex-col gap-5 border border-l-4 border-white/10 bg-[#141414] px-6 py-8 sm:flex-row sm:items-center sm:gap-6 sm:px-8">
      <span className="bg-brand-400 grid size-12 shrink-0 place-items-center text-black">
        {icon}
      </span>
      <div className="flex-1">
        <h3 className="font-heading text-2xl leading-tight font-medium tracking-[0.03em] text-white uppercase">
          {title}
        </h3>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-white/60">{description}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
