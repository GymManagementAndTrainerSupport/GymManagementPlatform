'use client';

import { CheckIcon } from '@/shared/ui/icons';

/**
 * Registration progress, sized to the space it gets (container queries), not the window. Roomy:
 * numbered steps with labels (completed ones can be revisited). Narrower (e.g. the form column of
 * the modal): numbers, with only the current step's label. Narrow (phones): "Step 2 of 5: Owner
 * account" with a progress bar.
 */
export function Stepper({
  steps,
  current,
  reached,
  onGo,
  label,
  progress,
  completedLabel,
  currentLabel,
}: {
  steps: string[];
  current: number;
  /** Highest step the visitor has reached; steps up to it can be revisited. */
  reached: number;
  onGo: (index: number) => void;
  label: string;
  /** "Step {n} of {total}" */
  progress: string;
  completedLabel: string;
  currentLabel: string;
}) {
  const total = steps.length;
  return (
    <nav aria-label={label} className="@container">
      <div className="@md:hidden">
        <p className="text-sm text-white/60">
          {progress.replace('{n}', String(current + 1)).replace('{total}', String(total))}
          <span className="text-white">: {steps[current]}</span>
        </p>
        <div aria-hidden="true" className="mt-3 h-1 bg-white/10">
          <div
            className="bg-brand-400 h-full motion-safe:transition-[width]"
            style={{ width: `${((current + 1) / total) * 100}%` }}
          />
        </div>
      </div>
      <ol className="hidden @md:flex">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const reachable = index <= reached && !active;
          const content = (
            <>
              <span
                className={`font-heading grid size-9 shrink-0 place-items-center border text-sm ${active ? 'border-brand-400 bg-brand-400 text-black' : done ? 'border-brand-400 text-brand-400' : 'border-white/20 text-white/50'}`}
              >
                {done ? <CheckIcon className="size-4" /> : index + 1}
              </span>
              <span
                className={`text-sm leading-tight ${active ? 'font-semibold text-white' : done ? 'text-white/80' : 'text-white/45'} ${active ? '' : '@max-3xl:sr-only'}`}
              >
                {step}
                {(active || done) && (
                  <span className="sr-only"> ({active ? currentLabel : completedLabel})</span>
                )}
              </span>
            </>
          );
          return (
            <li
              key={step}
              className="flex flex-1 items-center gap-3 after:mx-2 after:h-px after:flex-1 after:bg-white/15 last:flex-none last:after:hidden @3xl:after:mx-3"
            >
              {reachable ? (
                <button
                  type="button"
                  onClick={() => onGo(index)}
                  className="focus-visible:outline-brand-400 flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  {content}
                </button>
              ) : (
                <span
                  aria-current={active ? 'step' : undefined}
                  className="flex items-center gap-3"
                >
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
