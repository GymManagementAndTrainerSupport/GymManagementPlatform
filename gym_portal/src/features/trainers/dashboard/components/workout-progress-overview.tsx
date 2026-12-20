import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, TrendingUpIcon } from '@/shared/ui/icons';
import type { WorkoutProgressSummary } from '../types/trainer-dashboard.types';

export function WorkoutProgressOverview({
  locale,
  summary,
}: {
  locale: Locale;
  summary: WorkoutProgressSummary | null;
}) {
  if (!summary) return null;

  return (
    <section
      aria-labelledby="workout-progress-heading"
      className="rounded-xl border border-zinc-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="border-brand-500/25 bg-brand-400/15 text-brand-700 grid size-8 place-items-center rounded-lg border">
            <TrendingUpIcon className="size-4" />
          </span>
          <div>
            <h3
              id="workout-progress-heading"
              className="text-base font-bold tracking-tight text-zinc-950"
            >
              Workout Progress Overview
            </h3>
            <p className="text-xs text-zinc-500">
              {summary.periodLabel} · {summary.totalCompletedSessions} of{' '}
              {summary.totalScheduledSessions} scheduled sessions logged (
              {summary.overallCompletionRatePercent}%) · {summary.membersWithMeasurementsCount}{' '}
              clients with recorded measurements
            </p>
          </div>
        </div>

        <Link
          href={`/${locale}/trainer/progress`}
          className="text-brand-700 hover:text-brand-800 focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded text-xs font-semibold hover:underline focus-visible:outline-2"
        >
          <span>Member Progress</span>
          <ChevronRightIcon className="size-3.5" />
        </Link>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        {summary.memberHighlights.map((member) => (
          <Link
            key={member.memberId}
            href={`/${locale}/trainer/progress?memberId=${encodeURIComponent(member.memberId)}`}
            className="focus-visible:outline-brand-600 rounded-lg border border-zinc-200 bg-zinc-50/50 p-3.5 motion-safe:transition-colors hover:border-zinc-300 hover:bg-white focus-visible:outline-2"
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-sm font-semibold text-zinc-950">{member.memberName}</p>
              <span className="text-brand-700 font-mono text-xs font-bold tabular-nums">
                {member.completionRatePercent}%
              </span>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="bg-brand-500 h-full rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, member.completionRatePercent))}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-zinc-600">
              {member.completedSessions}/{member.scheduledSessions} sessions logged
            </p>
            <p className="mt-0.5 truncate text-[11px] text-zinc-500">
              {member.measurementSummary ?? 'No new measurements recorded'}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
