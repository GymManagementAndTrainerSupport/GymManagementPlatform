'use client';

export function SettingsSection({
  id,
  number,
  title,
  description,
  children,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="space-y-4 border-t border-white/15 pt-7 first:border-t-0 first:pt-0"
    >
      <div>
        <h2 id={`${id}-heading`} className="text-base font-semibold text-white">
          <span className="text-brand-400 mr-2 font-mono text-xs">{number}</span>
          {title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-white/60">{description}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function SettingToggleRow({
  id,
  label,
  description,
  checked,
  disabled = false,
  badge,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="text-sm font-medium text-white">
            {label}
          </label>
          {badge && (
            <span className="border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/65 uppercase">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-white/55">{description}</p>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`focus-visible:outline-brand-400 relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked
            ? 'border-brand-400 bg-brand-400'
            : 'border-white/25 bg-black/50 hover:border-white/45'
        }`}
      >
        <span
          aria-hidden="true"
          className={`size-4 rounded-full transition-transform ${
            checked ? 'translate-x-[22px] bg-black' : 'translate-x-[3px] bg-white/75'
          }`}
        />
      </button>
    </div>
  );
}
