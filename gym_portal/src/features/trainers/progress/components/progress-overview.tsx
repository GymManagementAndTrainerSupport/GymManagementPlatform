import { ActivityIcon, CheckSquareIcon, DumbbellIcon, TrendingUpIcon } from '@/shared/ui/icons';
import { formatDelta } from '../lib/progress-metrics';
import type { ProgressOverviewMetrics } from '../types/member-progress.types';

/**
 * Summary metrics derived strictly from recorded workout logs and body measurements in the
 * selected time period. Values that cannot be calculated reliably show explicit unavailable text.
 */
export function ProgressOverview({
  overview,
  periodLabel,
}: {
  overview: ProgressOverviewMetrics;
  periodLabel: string;
}) {
  const weightDelta = formatDelta(overview.measurementDeltas.weightKg, 'kg');
  const fatDelta = formatDelta(overview.measurementDeltas.bodyFatPercent, '%');
  const waistDelta = formatDelta(overview.measurementDeltas.waistCm, 'cm');

  const changeParts = [weightDelta, fatDelta, waistDelta ? `${waistDelta} waist` : null].filter(
    Boolean
  );

  const cards = [
    {
      label: 'Workout Completion',
      value:
        overview.completionRatePercent !== null ? `${overview.completionRatePercent}%` : '—',
      subtext:
        overview.scheduledWorkouts > 0
          ? `${overview.completedWorkouts} of ${overview.scheduledWorkouts} logged sessions completed`
          : `No sessions recorded (${periodLabel.toLowerCase()})`,
      icon: CheckSquareIcon,
    },
    {
      label: 'Workout Consistency',
      value: overview.sessionsPerWeek !== null ? `${overview.sessionsPerWeek} / wk` : '—',
      subtext:
        overview.sessionsPerWeek !== null
          ? `Average logged frequency (${periodLabel.toLowerCase()})`
          : 'No active logs in this period',
      icon: DumbbellIcon,
    },
    {
      label: 'Latest Weight',
      value: overview.latestWeightKg !== null ? `${overview.latestWeightKg} kg` : '—',
      subtext:
        overview.latestBodyFatPercent !== null
          ? `${overview.latestBodyFatPercent}% body fat recorded`
          : 'No body composition recorded',
      icon: ActivityIcon,
    },
    {
      label: 'Measurement Change',
      value: changeParts.length > 0 ? changeParts[0]! : '—',
      subtext:
        changeParts.length > 1
          ? changeParts.slice(1).join(' · ')
          : overview.measurementCount === 1
            ? 'Needs 2+ records to compare'
            : 'No measurements in this period',
      icon: TrendingUpIcon,
    },
  ];

  return (
    <section aria-labelledby="progress-overview-heading" className="mb-6">
      <h3 id="progress-overview-heading" className="sr-only">
        Progress Overview
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, subtext, icon: Icon }) => (
          <div
            key={label}
            className="border border-white/20 bg-white/10 p-4 text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/15 ring-inset backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-white/65 uppercase">
                {label}
              </p>
              <Icon aria-hidden="true" className="text-brand-400 size-4 shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-white tabular-nums">
              {value}
            </p>
            <p className="mt-1 text-xs text-white/65">{subtext}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
