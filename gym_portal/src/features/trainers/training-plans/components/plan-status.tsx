import type { WorkoutPlan, WorkoutPlanStatus } from '../types/training-plans.types';

export const PLAN_STATUS_LABELS: Record<WorkoutPlanStatus, string> = {
  ACTIVE: 'Active',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
};

const DOTS: Record<WorkoutPlanStatus, string> = {
  ACTIVE: 'bg-brand-400',
  DRAFT: 'bg-amber-300',
  ARCHIVED: 'bg-white/35',
};

/** A dot and a word: the word carries the meaning. */
export function PlanStatus({ status }: { status: WorkoutPlanStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-white/85">
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${DOTS[status]}`} />
      {PLAN_STATUS_LABELS[status]}
    </span>
  );
}

/** Shown for plans that came from an approved AI draft. */
export function PlanOrigin({ plan }: { plan: Pick<WorkoutPlan, 'origin'> }) {
  return plan.origin === 'AI_APPROVED' ? (
    <span className="text-[11px] font-semibold tracking-[0.06em] text-white/50 uppercase">
      From approved AI draft
    </span>
  ) : null;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
export const formatPlanDate = (iso: string) => dateFormat.format(new Date(iso));

export const primaryButton =
  'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
