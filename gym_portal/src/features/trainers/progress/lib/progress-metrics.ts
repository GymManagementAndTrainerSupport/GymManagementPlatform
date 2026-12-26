import {
  formatMeasurementDelta,
  isWithinProgressRange,
  PROGRESS_RANGE_LABELS,
  type ProgressTimeRange,
} from '@/shared/utils/progress-metrics';
import type {
  BodyMeasurementRecord,
  MeasurementDeltas,
  ProgressOverviewMetrics,
  WorkoutProgressLog,
} from '../types/member-progress.types';

export { PROGRESS_RANGE_LABELS };

export const isWithinRange = isWithinProgressRange;
export const formatDelta = formatMeasurementDelta;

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
