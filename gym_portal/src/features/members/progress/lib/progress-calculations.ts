import type { Locale } from '@/shared/i18n/config';
import { addDaysIso, weekDatesFor } from '@/shared/utils/calendar-week';
import { formatShortDate } from '@/shared/utils/format-date';
import {
  formatMeasurementDelta,
  isWithinProgressRange,
  type ProgressTimeRange,
} from '@/shared/utils/progress-metrics';
import type {
  ComputedMemberProgressView,
  ExercisePerformanceOption,
  MeasurementMetricKey,
  MeasurementMetricMeta,
  MemberAttendanceRecord,
  MemberBodyMeasurementRecord,
  MemberProgressWorkoutLog,
  WeeklyConsistencyBucket,
} from '../types/member-progress.types';

export const MEASUREMENT_METRICS: readonly MeasurementMetricMeta[] = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'bodyFatPercent', label: 'Body Fat', unit: '%' },
  { key: 'waistCm', label: 'Waist', unit: 'cm' },
  { key: 'chestCm', label: 'Chest', unit: 'cm' },
  { key: 'hipsCm', label: 'Hips', unit: 'cm' },
  { key: 'armCm', label: 'Arm', unit: 'cm' },
  { key: 'thighCm', label: 'Thigh', unit: 'cm' },
] as const;

export function getMeasurementMetricMeta(key: MeasurementMetricKey): MeasurementMetricMeta {
  return MEASUREMENT_METRICS.find((m) => m.key === key) ?? MEASUREMENT_METRICS[0];
}

export function computeRecordDelta(
  current: number | null,
  previous: number | null
): number | null {
  if (current === null || previous === null) return null;
  return Number((current - previous).toFixed(1));
}

export function formatRecordDelta(delta: number | null, unit: string): string | null {
  return formatMeasurementDelta(delta, unit);
}

function formatWeekRangeLabel(weekStartIso: string, locale: Locale): string {
  const weekEndIso = addDaysIso(weekStartIso, 6);
  const startMonthDay = formatShortDate(weekStartIso, locale).replace(/,\s*\d{4}$/, '');
  const endMonthDay = formatShortDate(weekEndIso, locale).replace(/,\s*\d{4}$/, '');
  if (locale === 'en' && weekStartIso.slice(0, 7) === weekEndIso.slice(0, 7)) {
    return `${startMonthDay}–${Number(weekEndIso.slice(8, 10))}`;
  }
  return `${startMonthDay}–${endMonthDay}`;
}

function buildWeeklyConsistency(
  logsNewestFirst: MemberProgressWorkoutLog[],
  locale: Locale
): WeeklyConsistencyBucket[] {
  if (logsNewestFirst.length === 0) return [];

  const buckets = new Map<string, WeeklyConsistencyBucket>();

  for (const log of logsNewestFirst) {
    const isoDay = log.loggedAt.slice(0, 10);
    const weekStart = weekDatesFor(isoDay)[0];
    let bucket = buckets.get(weekStart);
    if (!bucket) {
      bucket = {
        weekStartIso: weekStart,
        weekLabel: formatWeekRangeLabel(weekStart, locale),
        completed: 0,
        partial: 0,
        missed: 0,
        total: 0,
      };
      buckets.set(weekStart, bucket);
    }
    if (log.status === 'COMPLETED') bucket.completed += 1;
    else if (log.status === 'PARTIAL') bucket.partial += 1;
    else bucket.missed += 1;
    bucket.total += 1;
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.weekStartIso.localeCompare(b.weekStartIso))
    .slice(-8);
}

function buildExerciseSeries(
  logsNewestFirst: MemberProgressWorkoutLog[]
): ExercisePerformanceOption[] {
  const chronological = [...logsNewestFirst]
    .filter((log) => log.status !== 'MISSED')
    .sort((a, b) => Date.parse(a.loggedAt) - Date.parse(b.loggedAt));

  const grouped = new Map<
    string,
    {
      exerciseName: string;
      hasLoad: boolean;
      entries: { id: string; loggedAt: string; loadKg: number | null; setsCompleted: number }[];
    }
  >();

  for (const log of chronological) {
    for (const ex of log.exercises) {
      let bucket = grouped.get(ex.exerciseName);
      if (!bucket) {
        bucket = { exerciseName: ex.exerciseName, hasLoad: false, entries: [] };
        grouped.set(ex.exerciseName, bucket);
      }
      if (ex.loadKg !== null) bucket.hasLoad = true;
      bucket.entries.push({
        id: `${log.id}-${ex.exerciseName}`,
        loggedAt: log.loggedAt,
        loadKg: ex.loadKg,
        setsCompleted: ex.setsCompleted,
      });
    }
  }

  const series: ExercisePerformanceOption[] = [];
  for (const bucket of grouped.values()) {
    const unit: 'kg' | 'sets' = bucket.hasLoad ? 'kg' : 'sets';
    const points = bucket.entries
      .filter((e) => (unit === 'kg' ? e.loadKg !== null : true))
      .map((e) => ({
        id: e.id,
        loggedAt: e.loggedAt,
        value: unit === 'kg' ? (e.loadKg as number) : e.setsCompleted,
      }));

    if (points.length === 0) continue;

    const latestValue = points[points.length - 1].value;
    const earliestValue = points[0].value;
    const deltaValue =
      points.length >= 2 ? Number((latestValue - earliestValue).toFixed(1)) : null;

    series.push({
      exerciseName: bucket.exerciseName,
      unit,
      sessionCount: points.length,
      latestValue,
      deltaValue,
      points,
    });
  }

  // Put exercises with >= 2 sessions first, ordered by session count descending.
  return series.sort((a, b) => {
    const aReady = a.sessionCount >= 2 ? 1 : 0;
    const bReady = b.sessionCount >= 2 ? 1 : 0;
    if (aReady !== bReady) return bReady - aReady;
    return b.sessionCount - a.sessionCount;
  });
}

function resolvePeriodSpan(
  range: ProgressTimeRange,
  timestamps: string[],
  referenceDate: Date
): { periodStartIso: string | null; periodEndIso: string | null; expectedCheckIns: number } {
  const endIso = referenceDate.toISOString();
  if (range === '30d') {
    return {
      periodStartIso: `${addDaysIso(endIso.slice(0, 10), -30)}T00:00:00.000Z`,
      periodEndIso: endIso,
      expectedCheckIns: 14,
    };
  }
  if (range === '90d') {
    return {
      periodStartIso: `${addDaysIso(endIso.slice(0, 10), -90)}T00:00:00.000Z`,
      periodEndIso: endIso,
      expectedCheckIns: 42,
    };
  }
  if (timestamps.length === 0) {
    return { periodStartIso: null, periodEndIso: null, expectedCheckIns: 14 };
  }
  const sortedMs = timestamps.map((ts) => Date.parse(ts)).sort((a, b) => a - b);
  const earliestIso = new Date(sortedMs[0]).toISOString();
  const daysSpan = Math.max(30, (referenceDate.getTime() - sortedMs[0]) / 86_400_000);
  return {
    periodStartIso: earliestIso,
    periodEndIso: endIso,
    expectedCheckIns: Math.max(14, Math.round((daysSpan / 30) * 14)),
  };
}

/**
 * Pure aggregation engine computing overview metrics, deltas, weekly completion bars,
 * and exercise performance series strictly from recorded measurements, logs, and attendance.
 */
export function computeMemberProgressData(
  input: {
    measurements: MemberBodyMeasurementRecord[];
    workoutLogs: MemberProgressWorkoutLog[];
    attendance: MemberAttendanceRecord[];
    range: ProgressTimeRange;
    locale?: Locale;
  },
  referenceDate: Date = new Date()
): ComputedMemberProgressView {
  const locale = input.locale ?? 'en';

  const measurementsNewestFirst = input.measurements
    .filter((m) => isWithinProgressRange(m.recordedAt, input.range, referenceDate))
    .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));

  const workoutLogsNewestFirst = input.workoutLogs
    .filter((l) => isWithinProgressRange(l.loggedAt, input.range, referenceDate))
    .sort((a, b) => Date.parse(b.loggedAt) - Date.parse(a.loggedAt));

  const attendanceInRange = input.attendance.filter((a) =>
    isWithinProgressRange(a.checkInAt, input.range, referenceDate)
  );

  const scheduledWorkouts = workoutLogsNewestFirst.length;
  const completedWorkouts = workoutLogsNewestFirst.filter((l) => l.status === 'COMPLETED').length;
  const completionRatePercent =
    scheduledWorkouts > 0 ? Math.round((completedWorkouts / scheduledWorkouts) * 100) : null;

  const span = resolvePeriodSpan(
    input.range,
    [
      ...measurementsNewestFirst.map((m) => m.recordedAt),
      ...workoutLogsNewestFirst.map((l) => l.loggedAt),
      ...attendanceInRange.map((a) => a.checkInAt),
    ],
    referenceDate
  );

  const checkInsCount = attendanceInRange.length;
  const attendanceRatePercent =
    checkInsCount > 0
      ? Math.min(100, Math.round((checkInsCount / span.expectedCheckIns) * 100))
      : null;

  const weightRecords = measurementsNewestFirst.filter(
    (m): m is MemberBodyMeasurementRecord & { weightKg: number } => m.weightKg !== null
  );
  const fatRecords = measurementsNewestFirst.filter(
    (m): m is MemberBodyMeasurementRecord & { bodyFatPercent: number } =>
      m.bodyFatPercent !== null
  );

  const latestWeightKg = weightRecords[0]?.weightKg ?? null;
  const weightDeltaKg =
    weightRecords.length >= 2
      ? computeRecordDelta(
          weightRecords[0].weightKg,
          weightRecords[weightRecords.length - 1].weightKg
        )
      : null;

  const latestBodyFatPercent = fatRecords[0]?.bodyFatPercent ?? null;
  const bodyFatDeltaPercent =
    fatRecords.length >= 2
      ? computeRecordDelta(
          fatRecords[0].bodyFatPercent,
          fatRecords[fatRecords.length - 1].bodyFatPercent
        )
      : null;

  // Include any metric that has at least 1 recorded point across the member's full history
  // so users can inspect metrics with sparse data and see explicit insufficient-data states.
  const availableMetrics = MEASUREMENT_METRICS.filter((meta) =>
    input.measurements.some((record) => record[meta.key] !== null)
  ).map((m) => m.key);

  return {
    range: input.range,
    overview: {
      completedWorkouts,
      scheduledWorkouts,
      completionRatePercent,
      checkInsCount,
      expectedCheckIns: span.expectedCheckIns,
      attendanceRatePercent,
      latestWeightKg,
      weightDeltaKg,
      latestBodyFatPercent,
      bodyFatDeltaPercent,
      latestRecordedAt: measurementsNewestFirst[0]?.recordedAt ?? null,
      periodStartIso: span.periodStartIso,
      periodEndIso: span.periodEndIso,
    },
    measurementsNewestFirst,
    workoutLogsNewestFirst,
    weeklyConsistency: buildWeeklyConsistency(workoutLogsNewestFirst, locale),
    availableMetrics: availableMetrics.length > 0 ? availableMetrics : ['weightKg'],
    exerciseSeries: buildExerciseSeries(workoutLogsNewestFirst),
  };
}
