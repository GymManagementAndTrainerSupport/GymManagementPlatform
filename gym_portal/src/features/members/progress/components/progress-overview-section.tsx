'use client';

import type { Locale } from '@/shared/i18n/config';
import { AnimatedProgressRing } from '@/shared/ui/animated-progress-ring';
import { formatShortDate } from '@/shared/utils/format-date';
import {
  PROGRESS_RANGE_LABELS,
  PROGRESS_TIME_RANGES,
  type ProgressTimeRange,
} from '@/shared/utils/progress-metrics';
import { formatRecordDelta } from '../lib/progress-calculations';
import type { ComputedOverviewSummary } from '../types/member-progress.types';

export function ProgressOverviewSection({
  locale,
  range,
  onRangeChange,
  activePlanTitle,
  overview,
}: {
  locale: Locale;
  range: ProgressTimeRange;
  onRangeChange: (nextRange: ProgressTimeRange) => void;
  activePlanTitle: string | null;
  overview: ComputedOverviewSummary;
}) {
  const weightDeltaLabel = formatRecordDelta(overview.weightDeltaKg, 'kg');
  const fatDeltaLabel = formatRecordDelta(overview.bodyFatDeltaPercent, '%');
  const measuredFull = overview.latestRecordedAt
    ? formatShortDate(overview.latestRecordedAt, locale)
    : null;
  const measuredShort = measuredFull ? measuredFull.replace(/,\s*\d{4}$/, '') : null;
  const measuredYear = overview.latestRecordedAt ? overview.latestRecordedAt.slice(0, 4) : null;

  const periodText =
    overview.periodStartIso && overview.periodEndIso
      ? `${formatShortDate(overview.periodStartIso, locale)} – ${formatShortDate(overview.periodEndIso, locale)}`
      : PROGRESS_RANGE_LABELS[range];

  return (
    <section
      aria-labelledby="progress-overview-heading"
      className="border-b border-white/10 pb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h2
            id="progress-overview-heading"
            className="text-base font-semibold tracking-tight text-white"
          >
            Progress Overview
          </h2>
          <p className="mt-0.5 text-xs text-white/65">
            {activePlanTitle ? `${activePlanTitle} · ` : ''}
            {periodText}
          </p>
        </div>

        <div
          role="group"
          aria-label="Select progress time range"
          className="inline-flex rounded border border-white/15 bg-black/40 p-0.5"
        >
          {PROGRESS_TIME_RANGES.map((option) => {
            const active = option === range;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => onRangeChange(option)}
                className={`focus-visible:outline-brand-400 rounded-sm px-3 py-1 text-xs font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
                  active
                    ? 'bg-brand-400 text-black'
                    : 'text-white/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                {PROGRESS_RANGE_LABELS[option]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-center gap-8 sm:justify-start sm:gap-12">
          <AnimatedProgressRing
            value={overview.completionRatePercent ?? 0}
            size={112}
            strokeWidth={8}
            accent="brand"
            label="Workout Completion"
            detail={
              overview.scheduledWorkouts > 0
                ? `${overview.completedWorkouts} of ${overview.scheduledWorkouts} sessions`
                : 'No logs in range'
            }
            ariaLabel={
              overview.completionRatePercent !== null
                ? `Workout completion: ${overview.completionRatePercent}%`
                : 'Workout completion: no data'
            }
          />

          <AnimatedProgressRing
            value={overview.attendanceRatePercent ?? 0}
            size={112}
            strokeWidth={8}
            accent="violet"
            label="Attendance Rate"
            detail={
              overview.checkInsCount > 0
                ? `${overview.checkInsCount} of ${overview.expectedCheckIns} check-ins`
                : 'No check-ins in range'
            }
            ariaLabel={
              overview.attendanceRatePercent !== null
                ? `Attendance rate: ${overview.attendanceRatePercent}%`
                : 'Attendance rate: no data'
            }
          />
        </div>

        <dl className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center sm:gap-5 sm:text-left lg:min-w-[21rem] lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="min-w-0">
            <dt className="text-[10px] font-medium tracking-[0.06em] text-white/55 uppercase sm:text-[11px]">
              Weight
            </dt>
            <dd className="mt-0.5 text-sm font-semibold whitespace-nowrap text-white tabular-nums sm:text-base">
              {overview.latestWeightKg !== null ? `${overview.latestWeightKg.toFixed(1)} kg` : '—'}
            </dd>
            {weightDeltaLabel && (
              <dd className="text-brand-300 text-[11px] font-medium whitespace-nowrap tabular-nums">
                {weightDeltaLabel}
              </dd>
            )}
          </div>

          <div className="min-w-0">
            <dt className="text-[10px] font-medium tracking-[0.06em] text-white/55 uppercase sm:text-[11px]">
              Body Fat
            </dt>
            <dd className="mt-0.5 text-sm font-semibold whitespace-nowrap text-white tabular-nums sm:text-base">
              {overview.latestBodyFatPercent !== null
                ? `${overview.latestBodyFatPercent.toFixed(1)}%`
                : '—'}
            </dd>
            {fatDeltaLabel && (
              <dd className="text-brand-300 text-[11px] font-medium whitespace-nowrap tabular-nums">
                {fatDeltaLabel}
              </dd>
            )}
          </div>

          <div className="min-w-0">
            <dt className="text-[10px] font-medium tracking-[0.06em] text-white/55 uppercase sm:text-[11px]">
              Measured
            </dt>
            <dd className="mt-0.5 text-sm font-semibold whitespace-nowrap text-white tabular-nums sm:text-base">
              {measuredShort ?? '—'}
            </dd>
            {measuredYear && (
              <dd className="text-[11px] whitespace-nowrap text-white/55 tabular-nums">
                {measuredYear}
              </dd>
            )}
          </div>
        </dl>
      </div>
    </section>
  );
}
