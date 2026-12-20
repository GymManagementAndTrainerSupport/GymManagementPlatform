import { CheckIcon } from '@/shared/ui/icons';
import type { AiDraft, ExerciseChange } from '../types/ai-drafts.types';
import type { WorkoutExercise } from '../types/training-plans.types';
import { exercisesByDay } from '../lib/plan-rules';

export const DRAFT_KIND_LABELS: Record<AiDraft['kind'], string> = {
  NEW_PLAN: 'New plan',
  PLAN_CHANGE: 'Plan change',
};

export const DRAFT_STATE_LABELS: Record<AiDraft['state'], string> = {
  PENDING_REVIEW: 'Awaiting review',
  NEEDS_REVISION: 'Edited · awaiting decision',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

const DOTS: Record<AiDraft['state'], string> = {
  PENDING_REVIEW: 'bg-amber-300',
  NEEDS_REVISION: 'bg-amber-300',
  APPROVED: 'bg-brand-400',
  REJECTED: 'bg-rose-400',
};

export function DraftState({ state }: { state: AiDraft['state'] }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-white/85">
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${DOTS[state]}`} />
      {DRAFT_STATE_LABELS[state]}
    </span>
  );
}

const rest = (seconds: number | null) =>
  seconds === null
    ? 'no rest set'
    : seconds >= 60 && seconds % 60 === 0
      ? `rest ${seconds / 60} min`
      : `rest ${seconds} s`;
export const dose = (row: WorkoutExercise) =>
  `${row.sets} × ${row.reps} · ${rest(row.restSeconds)}`;

const dayHeading = 'text-brand-400 mb-2 text-xs font-bold tracking-[0.14em] uppercase';
const box = 'divide-y divide-white/10 border border-white/15 bg-zinc-900/75';

/** The proposed exercises of a new plan, day by day. */
export function ProposedDays({ exercises }: { exercises: WorkoutExercise[] }) {
  return (
    <div className="grid gap-4">
      {exercisesByDay(exercises).map(([day, rows]) => (
        <section key={day} aria-label={`Day ${day}`}>
          <h4 className={dayHeading}>Day {day}</h4>
          <ul className={box}>
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3"
              >
                <span className="text-sm font-semibold text-white">{row.exercise}</span>
                <span className="text-sm text-white/80">{dose(row)}</span>
                {row.notes && <span className="w-full text-xs text-white/55">{row.notes}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const CHANGE_LABEL = {
  added: 'New',
  removed: 'Removed',
  changed: 'Changed',
  same: 'No change',
} as const;
const CHANGE_STYLE = {
  added: 'border-l-brand-400',
  removed: 'border-l-rose-400',
  changed: 'border-l-amber-300',
  same: 'border-l-transparent',
} as const;

/** A plan change, exercise by exercise: what is new, removed or changed against the current plan. */
export function ChangeDays({ changes }: { changes: ExerciseChange[] }) {
  const byDay = new Map<number, ExerciseChange[]>();
  for (const change of changes) {
    const day = change.type === 'removed' ? change.current.day : change.proposed.day;
    byDay.set(day, [...(byDay.get(day) ?? []), change]);
  }
  return (
    <div className="grid gap-4">
      {[...byDay.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([day, list]) => (
          <section key={day} aria-label={`Day ${day}`}>
            <h4 className={dayHeading}>Day {day}</h4>
            <ul className={box}>
              {list.map((change) => {
                const row = change.type === 'removed' ? change.current : change.proposed;
                return (
                  <li
                    key={`${change.type}-${row.id}`}
                    className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 border-l-4 px-4 py-3 ${CHANGE_STYLE[change.type]}`}
                  >
                    <span className="w-20 shrink-0 text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">
                      {CHANGE_LABEL[change.type]}
                    </span>
                    <span
                      className={`min-w-0 flex-1 text-sm font-semibold ${change.type === 'removed' ? 'text-white/50 line-through' : 'text-white'}`}
                    >
                      {row.exercise}
                    </span>
                    <span className="text-sm text-white/80">
                      {change.type === 'changed' ? (
                        <>
                          <span className="text-white/50">{dose(change.current)}</span> →{' '}
                          <span className="font-semibold text-white">{dose(change.proposed)}</span>
                        </>
                      ) : (
                        dose(row)
                      )}
                    </span>
                    {change.type !== 'removed' && change.proposed.notes && (
                      <span className="w-full pl-24 text-xs text-white/55">
                        {change.proposed.notes}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </div>
  );
}

/** What the draft was based on: shown so the trainer can judge it. */
export function BasedOn({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 grid gap-1.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-sm text-white/75">
          <CheckIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
          {item}
        </li>
      ))}
    </ul>
  );
}
