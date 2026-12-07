'use client';

import { useFormStatus } from 'react-dom';
import { buttonClassName } from '@/shared/ui/button';
import { CheckIcon } from '@/shared/ui/icons';

/** Page title and introduction of an auth page. */
export function AuthHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-7">
      <h1 className="font-heading text-4xl font-semibold tracking-[0.01em] uppercase sm:text-5xl">
        {title}
      </h1>
      {intro && <p className="mt-3 text-[15px] leading-relaxed text-white/70">{intro}</p>}
    </div>
  );
}

const tones = {
  error: { box: 'border-red-400 bg-red-400/10', mark: '!' },
  info: { box: 'border-white/30 bg-white/5', mark: 'i' },
  success: { box: 'border-brand-400 bg-brand-400/10', mark: null },
};

/**
 * A message about the whole form (wrong password, link sent, session ended…). Errors are
 * announced at once (alert); the rest politely (status). A mark, not just colour, sets the tone.
 */
export function AuthFeedback({
  tone,
  title,
  children,
  id,
}: {
  tone: keyof typeof tones;
  title?: string;
  children?: React.ReactNode;
  id?: string;
}) {
  const { box, mark } = tones[tone];
  return (
    <div
      id={id}
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mb-6 flex gap-3 border-l-4 px-4 py-3 text-sm leading-relaxed ${box}`}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-current text-[11px] font-bold"
      >
        {mark ?? <CheckIcon className="size-3" />}
      </span>
      <div>
        {title && <p className="font-semibold text-white">{title}</p>}
        {children && <div className="text-white/85">{children}</div>}
      </div>
    </div>
  );
}

/** The form's main button: shows progress and refuses a second press while the form is sent. */
export function SubmitButton({
  label,
  pendingLabel,
  disabled = false,
}: {
  label: string;
  pendingLabel: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={buttonClassName({ size: 'lg', className: 'w-full' })}
    >
      {pending && (
        <span
          aria-hidden="true"
          className="size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
        />
      )}
      {pending ? pendingLabel : label}
    </button>
  );
}
