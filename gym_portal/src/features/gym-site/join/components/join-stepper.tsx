import { CheckIcon } from '@/shared/ui/icons';
import { fill } from '../../lib/content';
import type { JoinShared } from './join-gym';

export const JOIN_STEPS = ['plan', 'branch', 'details', 'review', 'done'] as const;
export type JoinStepKey = (typeof JOIN_STEPS)[number];

/** Progress through the five steps. Phones show the current step's name only. */
export function JoinStepper({
  shared: { t, theme },
  current,
}: {
  shared: JoinShared;
  current: number;
}) {
  const total = JOIN_STEPS.length;
  return (
    <nav
      aria-label={t.steps.label}
      className={`border-b px-5 py-3 sm:px-7 print:hidden ${theme.line}`}
    >
      <p className={`text-sm md:hidden ${theme.muted}`}>
        {fill(t.steps.progress, { n: current + 1, total })}:{' '}
        <span className="font-semibold text-current">{t.steps[JOIN_STEPS[current]]}</span>
      </p>
      <ol className="hidden items-center gap-2 md:flex">
        {JOIN_STEPS.map((key, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          return (
            <li
              key={key}
              aria-current={state === 'current' ? 'step' : undefined}
              className="flex min-w-0 flex-1 items-center gap-2 text-sm"
            >
              <span
                className={`grid size-7 shrink-0 place-items-center text-xs font-semibold ${theme.step[state]}`}
              >
                {state === 'done' ? <CheckIcon className="size-4" aria-hidden /> : index + 1}
              </span>
              <span
                className={`truncate ${state === 'current' ? 'font-semibold' : state === 'upcoming' ? theme.muted : ''}`}
              >
                {t.steps[key]}
                {state !== 'upcoming' && (
                  <span className="sr-only">
                    {' '}
                    ({state === 'done' ? t.steps.completed : t.steps.current})
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
