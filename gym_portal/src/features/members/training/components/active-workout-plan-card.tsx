import { MembershipStatusPill } from '@/shared/layout/portal/portal-status-pill';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { formatShortDate } from '@/shared/utils/format-date';
import type { Locale } from '@/shared/i18n/config';
import type { MemberActiveWorkoutPlan } from '../types/member-training.types';

export function ActiveWorkoutPlanCard({
  locale,
  plan,
}: {
  locale: Locale;
  plan: MemberActiveWorkoutPlan | null;
}) {
  return (
    <section
      aria-labelledby="active-workout-plan-heading"
      className={`${portalGlassPanel} rounded p-5 sm:p-6`}
    >
      {plan ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
            <div>
              <p className="text-xs font-medium tracking-[0.04em] text-white/75 uppercase">
                Active Workout Plan
              </p>
              <h3
                id="active-workout-plan-heading"
                className="mt-1 text-xl font-semibold tracking-tight text-white"
              >
                {plan.title}
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-white/75">{plan.description}</p>
            </div>
            <MembershipStatusPill status={plan.status === 'ACTIVE' ? 'ACTIVE' : 'CANCELLED'} />
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-white/60">Assigned Trainer</dt>
              <dd className="mt-1 font-semibold text-white">{plan.trainerName}</dd>
            </div>

            <div>
              <dt className="text-xs text-white/60">Plan Duration</dt>
              <dd className="mt-1 font-semibold text-white">
                {plan.durationWeeks} weeks ({plan.trainingDaysPerWeek} days / week)
              </dd>
            </div>

            <div>
              <dt className="text-xs text-white/60">Active Dates</dt>
              <dd className="mt-1 font-semibold text-white tabular-nums">
                {formatShortDate(plan.startDate, locale)} – {formatShortDate(plan.endDate, locale)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-white/60">Weekly Cadence</dt>
              <dd className="mt-1 text-xs font-medium text-white/90">
                {plan.trainingDayLabels.join(' · ')}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <div className="py-4 text-center sm:text-left">
          <p className="text-xs font-medium tracking-[0.04em] text-white/75 uppercase">
            Active Workout Plan
          </p>
          <h3 id="active-workout-plan-heading" className="mt-2 text-lg font-semibold text-white">
            No active workout plan assigned yet
          </h3>
          <p className="mt-1 text-sm text-white/70">
            Once your trainer creates and activates a personalized training plan for you, your
            weekly schedule and exercises will appear here.
          </p>
        </div>
      )}
    </section>
  );
}
