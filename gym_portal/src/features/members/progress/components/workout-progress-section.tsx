import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import type {
  MemberProgressWorkoutLog,
  WeeklyConsistencyBucket,
} from '../types/member-progress.types';

export function WorkoutProgressSection({
  locale,
  workoutLogsNewestFirst,
  weeklyConsistency,
}: {
  locale: Locale;
  workoutLogsNewestFirst: MemberProgressWorkoutLog[];
  weeklyConsistency: WeeklyConsistencyBucket[];
}) {
  const completedCount = workoutLogsNewestFirst.filter((l) => l.status === 'COMPLETED').length;
  const timedSessions = workoutLogsNewestFirst.filter(
    (l): l is MemberProgressWorkoutLog & { durationMinutes: number } =>
      l.durationMinutes !== null && l.status !== 'MISSED'
  );
  const avgDuration =
    timedSessions.length > 0
      ? Math.round(
          timedSessions.reduce((acc, item) => acc + item.durationMinutes, 0) /
            timedSessions.length
        )
      : null;

  return (
    <section
      aria-labelledby="workout-progress-heading"
      className="border-t border-white/10 pt-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="workout-progress-heading"
            className="text-base font-semibold tracking-tight text-white"
          >
            Workout Progress
          </h2>
          <p className="mt-0.5 text-xs text-white/65 tabular-nums">
            {completedCount} completed of {workoutLogsNewestFirst.length} scheduled sessions
            {avgDuration !== null ? ` · Avg ${avgDuration} min` : ''}
          </p>
        </div>

        <Link
          href={`/${locale}/member/training`}
          className="text-brand-300 hover:text-brand-200 focus-visible:outline-brand-400 rounded text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
        >
          Open My Training →
        </Link>
      </div>

      {workoutLogsNewestFirst.length === 0 ? (
        <div className="rounded border border-dashed border-white/20 bg-black/30 px-4 py-8 text-center">
          <p className="text-sm font-semibold text-white">No workout activity in this period</p>
          <p className="mt-1 text-xs text-white/65">
            Completed training sessions will appear here once logged on My Training.
          </p>
        </div>
      ) : (
        <div className="rounded border border-white/15 bg-black/40 p-4 backdrop-blur-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold tracking-[0.06em] text-white/75 uppercase">
              Weekly Completion
            </span>
            <div className="flex items-center gap-3 text-[11px] text-white/65">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="bg-brand-400 size-2 rounded-full" />
                &gt; 50%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2 rounded-full bg-rose-500" />
                ≤ 50%
              </span>
            </div>
          </div>

          {weeklyConsistency.length >= 2 ? (
            <div className="-mt-10 flex items-end gap-3 overflow-x-auto pt-14 pb-1">
              {weeklyConsistency.map((week, idx) => {
                const ratio = week.total > 0 ? week.completed / week.total : 0;
                const fillPct = Math.round(ratio * 100);
                const isHealthy = ratio > 0.5;
                const isFirst = idx === 0;
                const isLast = idx === weeklyConsistency.length - 1;
                const tooltipAlign = isFirst
                  ? 'left-0'
                  : isLast
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2';

                return (
                  <div
                    key={week.weekStartIso}
                    tabIndex={0}
                    aria-label={`Week ${week.weekLabel}: ${fillPct}% completed (${week.completed} of ${week.total} sessions)`}
                    className="group focus-visible:outline-brand-400 relative flex min-w-[4.5rem] flex-1 cursor-default flex-col items-center gap-1.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    {/* Dark frosted tooltip matching portal style */}
                    <div
                      role="tooltip"
                      className={`pointer-events-none absolute bottom-full z-20 mb-2 rounded border border-white/20 bg-zinc-950/95 px-2.5 py-1.5 text-center whitespace-nowrap opacity-0 shadow-xl backdrop-blur-md group-focus-within:opacity-100 group-hover:opacity-100 motion-safe:transition-opacity ${tooltipAlign}`}
                    >
                      <p className="text-[11px] font-semibold text-white tabular-nums">
                        <span className={isHealthy ? 'text-brand-300' : 'text-rose-300'}>
                          {fillPct}%
                        </span>{' '}
                        · {week.completed} of {week.total} sessions
                      </p>
                      <p className="text-[10px] text-white/60">Week {week.weekLabel}</p>
                    </div>

                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        isHealthy ? 'text-brand-300' : 'text-rose-300'
                      }`}
                    >
                      {week.completed}/{week.total}
                    </span>

                    {/* Battery status bar */}
                    <div className="flex flex-col items-center">
                      {/* Battery terminal cap */}
                      <div
                        aria-hidden="true"
                        className={`h-1.5 w-4 rounded-t-[2px] border border-b-0 ${
                          isHealthy
                            ? 'border-brand-300/50 bg-brand-400/25'
                            : 'border-rose-300/50 bg-rose-400/25'
                        }`}
                      />
                      {/* Battery outer glass shell */}
                      <div
                        aria-hidden="true"
                        className={`relative flex h-24 w-10 flex-col justify-end overflow-hidden rounded-md border p-[3px] backdrop-blur-xs ${
                          isHealthy
                            ? 'border-brand-400/45 bg-white/[0.03]'
                            : 'border-rose-400/45 bg-white/[0.03]'
                        }`}
                      >
                        {/* Vertical glass specular highlight */}
                        <span className="pointer-events-none absolute inset-y-1.5 left-1 w-1 rounded-full bg-white/10" />
                        {fillPct > 0 && (
                          <div
                            className={`w-full rounded-[3px] border-t-2 motion-safe:transition-all motion-safe:duration-500 ${
                              isHealthy
                                ? 'border-brand-200/80 from-brand-400/55 via-brand-400/35 to-brand-300/20 bg-gradient-to-t shadow-[0_0_12px_rgba(62,207,142,0.2)]'
                                : 'border-rose-200/80 bg-gradient-to-t from-rose-500/55 via-rose-500/35 to-rose-400/20 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                            }`}
                            style={{ height: `${fillPct}%` }}
                          />
                        )}
                      </div>
                    </div>

                    <span className="text-[10px] font-medium whitespace-nowrap text-white/65">
                      {week.weekLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-white/60">
              Log sessions across 2+ weeks to view weekly completion trends.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
