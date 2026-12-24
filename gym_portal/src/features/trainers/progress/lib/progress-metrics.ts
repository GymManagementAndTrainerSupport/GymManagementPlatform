import type {
  BodyMeasurementRecord,
  MeasurementDeltas,
  ProgressOverviewMetrics,
  ProgressTimeRange,
  WorkoutProgressLog,
} from '../types/member-progress.types';

const RANGE_DAYS: Record<Exclude<ProgressTimeRange, 'all'>, number> = {
  '30d': 30,
  '90d': 90,
};

export const PROGRESS_RANGE_LABELS: Record<ProgressTimeRange, string> = {
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All recorded',
};

export function isWithinRange(
  isoDate: string,
  range: ProgressTimeRange,
  referenceDate: Date = new Date()
): boolean {
  if (range === 'all') return true;
  const cutoff = referenceDate.getTime() - RANGE_DAYS[range] * 86_400_000;
  return new Date(isoDate).getTime() >= cutoff;
}

function numericDelta(latest: number | null, earliest: number | null): number | null {
  if (latest === null || earliest === null) return null;
  return Number((latest - earliest).toFixed(1));
}

export function computeMeasurementDeltas(
  measurementsNewestFirst: BodyMeasurementRecord[]
): MeasurementDeltas {
  if (measurementsNewestFirst.length < 2) {
    return { weightKg: null, bodyFatPercent: null, waistCm: null };
  }
  const latest = measurementsNewestFirst[0];
  const earliest = measurementsNewestFirst[measurementsNewestFirst.length - 1];
  return {
    weightKg: numericDelta(latest.weightKg, earliest.weightKg),
    bodyFatPercent: numericDelta(latest.bodyFatPercent, earliest.bodyFatPercent),
    waistCm: numericDelta(latest.waistCm, earliest.waistCm),
  };
}

export function computeProgressOverview(
  measurementsNewestFirst: BodyMeasurementRecord[],
  logsNewestFirst: WorkoutProgressLog[],
  range: ProgressTimeRange,
  referenceDate: Date = new Date()
): ProgressOverviewMetrics {
  const scheduledWorkouts = logsNewestFirst.length;
  const completedWorkouts = logsNewestFirst.filter((log) => log.status === 'COMPLETED').length;
  const completionRatePercent =
    scheduledWorkouts > 0 ? Math.round((completedWorkouts / scheduledWorkouts) * 100) : null;

  const activeLogs = logsNewestFirst.filter((log) => log.status !== 'MISSED');
  let sessionsPerWeek: number | null = null;
  if (activeLogs.length > 0) {
    const weeks =
      range === '30d'
        ? 30 / 7
        : range === '90d'
          ? 90 / 7
          : Math.max(
              1,
              (referenceDate.getTime() -
                new Date(activeLogs[activeLogs.length - 1].loggedAt).getTime()) /
                (7 * 86_400_000)
            );
    sessionsPerWeek = Number((activeLogs.length / weeks).toFixed(1));
  }

  const latestMeasurement = measurementsNewestFirst[0] ?? null;

  return {
    completedWorkouts,
    scheduledWorkouts,
    completionRatePercent,
    sessionsPerWeek,
    measurementCount: measurementsNewestFirst.length,
    latestWeightKg: latestMeasurement?.weightKg ?? null,
    latestBodyFatPercent: latestMeasurement?.bodyFatPercent ?? null,
    measurementDeltas: computeMeasurementDeltas(measurementsNewestFirst),
  };
}

export function formatDelta(value: number | null, unit: string): string | null {
  if (value === null) return null;
  if (value === 0) return `0 ${unit}`;
  const sign = value > 0 ? '+' : '';
  return `${sign}${value} ${unit}`;
}
