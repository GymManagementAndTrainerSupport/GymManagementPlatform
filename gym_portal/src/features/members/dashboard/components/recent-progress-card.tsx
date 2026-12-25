import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { AnimatedProgressRing } from '@/shared/ui/animated-progress-ring';
import { formatMemberShortDate } from '../lib/format-date';
import type { MemberRecentProgressSummary } from '../types/member-dashboard.types';

function formatWeightDelta(deltaKg: number): string {
  const sign = deltaKg > 0 ? '+' : '';
  return `${sign}${deltaKg.toFixed(1)} kg`;
}

export function RecentProgressCard({
  locale,
  progress,
}: {
  locale: Locale;
  progress: MemberRecentProgressSummary | null;
}) {
  return (
    <section aria-labelledby="member-progress-heading" className="mt-8">
      <Link
        href={`/${locale}/member/progress`}
        aria-label="Recent Progress"
        className="focus-visible:outline-brand-400 group block rounded py-2 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <h3
          id="member-progress-heading"
          className="text-center text-xs font-medium tracking-[0.06em] text-white/75 uppercase motion-safe:transition-colors group-hover:text-white"
        >
          Recent Progress
        </h3>

        {progress ? (
          <div className="mt-6 flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-12 sm:gap-20">
              <AnimatedProgressRing
                value={progress.workoutCompletionPercent}
                size={120}
                strokeWidth={8}
                accent="brand"
                label="Workout Plan"
                detail={`${progress.workoutsCompletedInPeriod} of ${progress.workoutsScheduledInPeriod} sessions`}
              />

              <AnimatedProgressRing
                value={progress.visitGoalPercent}
                size={120}
                strokeWidth={8}
                accent="violet"
                label="Monthly Visits"
                detail={`${progress.monthlyVisits} of ${progress.monthlyVisitTarget} check-ins`}
              />
            </div>

            {progress.latestWeightKg !== null && (
              <p className="mt-6 text-center text-xs text-white/70 tabular-nums">
                Latest weight{' '}
                <span className="font-semibold text-white">
                  {progress.latestWeightKg.toFixed(1)} kg
                </span>
                {progress.weightChangeKg !== null && (
                  <span className="text-brand-300 ml-1.5 font-medium">
                    {formatWeightDelta(progress.weightChangeKg)}
                    {progress.measurementPeriodLabel
                      ? ` (${progress.measurementPeriodLabel})`
                      : ''}
                  </span>
                )}
                {progress.latestRecordedAt && (
                  <span className="text-white/55">
                    {' · '}
                    Recorded {formatMemberShortDate(progress.latestRecordedAt)}
                  </span>
                )}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-5 text-center">
            <p className="text-sm font-semibold text-white">No recent progress recorded yet</p>
            <p className="mt-1 text-xs text-white/65">
              Workout logs and measurements will appear here
            </p>
          </div>
        )}
      </Link>
    </section>
  );
}
