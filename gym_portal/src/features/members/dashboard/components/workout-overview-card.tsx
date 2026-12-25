import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { portalInteractiveCard } from '@/shared/layout/portal/portal-styles';
import type { MemberWorkoutOverview } from '../types/member-dashboard.types';

export function WorkoutOverviewCard({
  locale,
  workoutPlan,
}: {
  locale: Locale;
  workoutPlan: MemberWorkoutOverview | null;
}) {
  return (
    <Link
      href={`/${locale}/member/training?tab=workout-plans`}
      aria-label={workoutPlan ? `Workout Overview: ${workoutPlan.planTitle}` : 'Workout Overview'}
      className={`${portalInteractiveCard} flex flex-col justify-between`}
    >
      <span className="text-xs font-medium tracking-[0.04em] text-white/80 uppercase">
        Workout Overview
      </span>

      {workoutPlan ? (
        <div className="mt-4">
          <p className="text-lg font-semibold tracking-tight text-white">
            {workoutPlan.planTitle}
          </p>
          <p className="mt-1 text-xs text-white/70">Coach {workoutPlan.trainerName}</p>

          <div className="mt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/75">
                {workoutPlan.completedSessions} of {workoutPlan.totalScheduledSessions} sessions
              </span>
              <span className="font-semibold text-white tabular-nums">
                {workoutPlan.completionPercent}%
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="bg-brand-400 h-full rounded-full"
                style={{ width: `${workoutPlan.completionPercent}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm font-semibold text-white">No active workout plan</p>
          <p className="mt-1 text-xs text-white/65">Assigned plans will appear here</p>
        </div>
      )}
    </Link>
  );
}
