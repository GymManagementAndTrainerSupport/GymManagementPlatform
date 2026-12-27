'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '@/shared/ui/icons';
import { TrendLineChart, type TrendChartPoint } from '@/shared/ui/trend-line-chart';
import { formatShortDate } from '@/shared/utils/format-date';
import { PROGRESS_RANGE_LABELS, type ProgressTimeRange } from '@/shared/utils/progress-metrics';
import {
  computeRecordDelta,
  formatRecordDelta,
  getMeasurementMetricMeta,
} from '../lib/progress-calculations';
import type {
  ExercisePerformanceOption,
  MeasurementMetricKey,
  MemberBodyMeasurementRecord,
} from '../types/member-progress.types';

type ChartMode = 'measurements' | 'performance';

function shortChartLabel(iso: string, locale: Locale): string {
  return formatShortDate(iso, locale).replace(/,\s*\d{4}$/, '');
}

/**
 * Compact Progress Trends entry strip rendered on My Progress.
 * Opens the interactive trends chart inside a modal on `md+` screens and a dedicated full page on `< md`.
 */
export function ProgressTrendsTrigger({
  range,
  measurementsNewestFirst,
  exerciseSeries,
  onOpenTrends,
}: {
  range: ProgressTimeRange;
  measurementsNewestFirst: MemberBodyMeasurementRecord[];
  exerciseSeries: ExercisePerformanceOption[];
  onOpenTrends: () => void;
}) {
  const weightPoints = useMemo(
    () =>
      [...measurementsNewestFirst]
        .reverse()
        .filter(
          (r): r is MemberBodyMeasurementRecord & { weightKg: number } => r.weightKg !== null
        ),
    [measurementsNewestFirst]
  );

  const latestWeight = weightPoints[weightPoints.length - 1]?.weightKg ?? null;
  const weightDelta =
    weightPoints.length >= 2 ? computeRecordDelta(latestWeight, weightPoints[0].weightKg) : null;
  const weightDeltaText = formatRecordDelta(weightDelta, 'kg');

  const trackedExercises = exerciseSeries.filter((s) => s.sessionCount >= 2).length;

  return (
    <section aria-labelledby="progress-charts-heading" className="pt-1">
      <button
        type="button"
        onClick={onOpenTrends}
        className="focus-visible:outline-brand-400 group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-4 rounded px-2 py-2.5 text-left hover:bg-white/[0.04] focus-visible:outline-2 motion-safe:transition-colors"
      >
        <div className="min-w-0">
          <h2
            id="progress-charts-heading"
            className="text-base font-semibold tracking-tight text-white"
          >
            Progress Trends
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/70 tabular-nums">
            <span>{PROGRESS_RANGE_LABELS[range]}</span>
            {latestWeight !== null && (
              <>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span>
                  Weight:{' '}
                  <span className="font-medium text-white">{latestWeight.toFixed(1)} kg</span>
                  {weightDeltaText && (
                    <span className="text-brand-300 ml-1 font-medium">({weightDeltaText})</span>
                  )}
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-white/35">
              ·
            </span>
            <span>
              {trackedExercises} {trackedExercises === 1 ? 'exercise' : 'exercises'} with trend data
            </span>
          </p>
        </div>

        <ChevronRightIcon
          strokeWidth={2}
          className="group-hover:text-brand-300 size-6 shrink-0 text-white/75 group-hover:translate-x-1 motion-safe:transition-all sm:size-7"
        />
      </button>
    </section>
  );
}

function ProgressTrendsBody({
  locale,
  range,
  measurementsNewestFirst,
  availableMetrics,
  exerciseSeries,
  viewWidth = 780,
}: {
  locale: Locale;
  range: ProgressTimeRange;
  measurementsNewestFirst: MemberBodyMeasurementRecord[];
  availableMetrics: MeasurementMetricKey[];
  exerciseSeries: ExercisePerformanceOption[];
  viewWidth?: number;
}) {
  const [chartMode, setChartMode] = useState<ChartMode>('measurements');
  const [selectedMetric, setSelectedMetric] = useState<MeasurementMetricKey>(
    availableMetrics[0] ?? 'weightKg'
  );
  const [selectedExerciseName, setSelectedExerciseName] = useState<string | null>(
    exerciseSeries[0]?.exerciseName ?? null
  );

  const activeMetricKey: MeasurementMetricKey = availableMetrics.includes(selectedMetric)
    ? selectedMetric
    : (availableMetrics[0] ?? 'weightKg');
  const metricMeta = getMeasurementMetricMeta(activeMetricKey);

  const measurementPoints = useMemo<TrendChartPoint[]>(() => {
    return [...measurementsNewestFirst]
      .reverse()
      .filter((record) => record[activeMetricKey] !== null)
      .map((record) => ({
        id: record.id,
        label: shortChartLabel(record.recordedAt, locale),
        fullDateLabel: formatShortDate(record.recordedAt, locale),
        value: record[activeMetricKey] as number,
        note: record.notes,
      }));
  }, [measurementsNewestFirst, activeMetricKey, locale]);

  const measurementDelta =
    measurementPoints.length >= 2
      ? computeRecordDelta(
          measurementPoints[measurementPoints.length - 1].value,
          measurementPoints[0].value
        )
      : null;
  const measurementDeltaText = formatRecordDelta(measurementDelta, metricMeta.unit);

  const activeExercise =
    exerciseSeries.find((s) => s.exerciseName === selectedExerciseName) ??
    exerciseSeries[0] ??
    null;

  const exerciseChartPoints = useMemo<TrendChartPoint[]>(() => {
    if (!activeExercise) return [];
    return activeExercise.points.map((pt) => ({
      id: pt.id,
      label: shortChartLabel(pt.loggedAt, locale),
      fullDateLabel: formatShortDate(pt.loggedAt, locale),
      value: pt.value,
    }));
  }, [activeExercise, locale]);

  const exerciseDeltaText =
    activeExercise && activeExercise.deltaValue !== null
      ? formatRecordDelta(activeExercise.deltaValue, activeExercise.unit)
      : null;

  const isMeasurements = chartMode === 'measurements';

  return (
    <div className="flex flex-col">
      {/* Mode Switcher + Latest Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Switch trend chart category"
          className="inline-flex rounded border border-white/15 bg-black/40 p-0.5"
        >
          <button
            type="button"
            aria-pressed={isMeasurements}
            onClick={() => setChartMode('measurements')}
            className={`focus-visible:outline-brand-400 rounded-sm px-3 py-1 text-xs font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
              isMeasurements
                ? 'bg-brand-400 text-black'
                : 'text-white/75 hover:bg-white/5 hover:text-white'
            }`}
          >
            Body Measurements
          </button>
          <button
            type="button"
            aria-pressed={!isMeasurements}
            onClick={() => setChartMode('performance')}
            className={`focus-visible:outline-brand-400 rounded-sm px-3 py-1 text-xs font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
              !isMeasurements
                ? 'bg-sky-400 text-black'
                : 'text-white/75 hover:bg-white/5 hover:text-white'
            }`}
          >
            Workout Performance
          </button>
        </div>

        {/* Active value & period change */}
        {isMeasurements
          ? measurementPoints.length > 0 && (
              <div className="text-right">
                <p className="text-sm font-semibold text-white tabular-nums">
                  {measurementPoints[measurementPoints.length - 1].value}
                  {metricMeta.unit === '%' ? '%' : ` ${metricMeta.unit}`}
                </p>
                {measurementDeltaText && (
                  <p className="text-brand-300 text-xs font-medium tabular-nums">
                    {measurementDeltaText}
                  </p>
                )}
              </div>
            )
          : activeExercise &&
            activeExercise.latestValue !== null && (
              <div className="text-right">
                <p className="text-sm font-semibold text-white tabular-nums">
                  {activeExercise.latestValue} {activeExercise.unit}
                </p>
                {exerciseDeltaText && (
                  <p
                    className={`text-xs font-medium tabular-nums ${
                      (activeExercise.deltaValue ?? 0) > 0
                        ? 'text-brand-300'
                        : (activeExercise.deltaValue ?? 0) < 0
                          ? 'text-amber-200'
                          : 'text-white/65'
                    }`}
                  >
                    {exerciseDeltaText}
                  </p>
                )}
              </div>
            )}
      </div>

      {/* Sub-metric or Exercise Pills */}
      {isMeasurements && availableMetrics.length > 1 && (
        <div
          role="group"
          aria-label="Choose body measurement metric"
          className="mt-4 flex flex-wrap gap-1.5"
        >
          {availableMetrics.map((metricKey) => {
            const meta = getMeasurementMetricMeta(metricKey);
            const active = metricKey === activeMetricKey;
            return (
              <button
                key={metricKey}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedMetric(metricKey)}
                className={`focus-visible:outline-brand-400 rounded border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 motion-safe:transition-colors ${
                  active
                    ? 'border-brand-400/50 bg-brand-400/15 text-brand-200'
                    : 'border-white/15 bg-black/30 text-white/70 hover:border-white/30 hover:text-white'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      )}

      {!isMeasurements && exerciseSeries.length > 0 && (
        <div
          role="group"
          aria-label="Choose exercise to inspect performance"
          className="mt-4 flex flex-wrap gap-1.5"
        >
          {exerciseSeries.map((series) => {
            const active = series.exerciseName === activeExercise?.exerciseName;
            return (
              <button
                key={series.exerciseName}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedExerciseName(series.exerciseName)}
                className={`focus-visible:outline-brand-400 rounded border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 motion-safe:transition-colors ${
                  active
                    ? 'border-sky-400/50 bg-sky-400/15 text-sky-200'
                    : 'border-white/15 bg-black/30 text-white/70 hover:border-white/30 hover:text-white'
                }`}
              >
                {series.exerciseName}
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-3 text-xs text-white/55">
        {isMeasurements
          ? `${metricMeta.label} (${metricMeta.unit}) · ${PROGRESS_RANGE_LABELS[range]}`
          : activeExercise
            ? `${activeExercise.exerciseName} (${activeExercise.unit === 'kg' ? 'working load in kg' : 'completed sets'}) · ${PROGRESS_RANGE_LABELS[range]}`
            : `Exercise load progression · ${PROGRESS_RANGE_LABELS[range]}`}
      </p>

      {/* Chart sits directly on the background; empty/insufficient states show a framed notice */}
      <div className="mt-3">
        {isMeasurements ? (
          measurementPoints.length >= 2 ? (
            <TrendLineChart
              points={measurementPoints}
              unit={metricMeta.unit}
              accent="brand"
              height={216}
              viewWidth={viewWidth}
              ariaLabel={`${metricMeta.label} trend from ${measurementPoints[0].value} to ${measurementPoints[measurementPoints.length - 1].value} ${metricMeta.unit}`}
            />
          ) : (
            <div className="flex min-h-[216px] flex-col items-center justify-center rounded border border-dashed border-white/20 bg-black/35 p-6 text-center backdrop-blur-sm">
              <p className="text-sm font-semibold text-white">
                {measurementPoints.length === 1
                  ? `Only 1 ${metricMeta.label.toLowerCase()} record in this period`
                  : `No ${metricMeta.label.toLowerCase()} records in this period`}
              </p>
              <p className="mt-1 max-w-sm text-xs text-white/60">
                At least 2 recorded {metricMeta.label.toLowerCase()} entries are needed to plot a
                reliable change line. Try expanding the time range or logging a new check-in.
              </p>
            </div>
          )
        ) : activeExercise && exerciseChartPoints.length >= 2 ? (
          <TrendLineChart
            points={exerciseChartPoints}
            unit={activeExercise.unit}
            accent="sky"
            height={216}
            viewWidth={viewWidth}
            ariaLabel={`${activeExercise.exerciseName} performance from ${exerciseChartPoints[0].value} to ${exerciseChartPoints[exerciseChartPoints.length - 1].value} ${activeExercise.unit}`}
          />
        ) : (
          <div className="flex min-h-[216px] flex-col items-center justify-center rounded border border-dashed border-white/20 bg-black/35 p-6 text-center backdrop-blur-sm">
            <p className="text-sm font-semibold text-white">
              {activeExercise
                ? `Only 1 logged session for ${activeExercise.exerciseName}`
                : 'No exercise performance logs in this period'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-white/60">
              {activeExercise
                ? 'Log this exercise in at least 2 sessions to view a progression chart.'
                : 'Complete workouts on My Training or expand your time range to visualize exercise trends.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Desktop (`md+`) top-layer modal displaying the interactive Progress Trends chart. */
export function ProgressTrendsModal({
  open,
  locale,
  range,
  measurementsNewestFirst,
  availableMetrics,
  exerciseSeries,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  range: ProgressTimeRange;
  measurementsNewestFirst: MemberBodyMeasurementRecord[];
  availableMetrics: MeasurementMetricKey[];
  exerciseSeries: ExercisePerformanceOption[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded border border-white/20 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/15 pb-3.5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-white">
              Progress Trends
            </h2>
            <p className="mt-0.5 text-xs text-white/65">
              Compare body measurement changes and exercise working load across{' '}
              {PROGRESS_RANGE_LABELS[range].toLowerCase()}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress trends"
            className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <ProgressTrendsBody
          locale={locale}
          range={range}
          measurementsNewestFirst={measurementsNewestFirst}
          availableMetrics={availableMetrics}
          exerciseSeries={exerciseSeries}
          viewWidth={780}
        />
      </div>
    </dialog>
  );
}

/** Small-screen (`< md`) dedicated full-page Progress Trends view with back button. */
export function ProgressTrendsFullPage({
  locale,
  range,
  measurementsNewestFirst,
  availableMetrics,
  exerciseSeries,
  onBack,
}: {
  locale: Locale;
  range: ProgressTimeRange;
  measurementsNewestFirst: MemberBodyMeasurementRecord[];
  availableMetrics: MeasurementMetricKey[];
  exerciseSeries: ExercisePerformanceOption[];
  onBack: () => void;
}) {
  return (
    <section aria-labelledby="mobile-trends-heading" className="space-y-4 py-1">
      <button
        type="button"
        onClick={onBack}
        className="focus-visible:outline-brand-400 inline-flex min-h-10 items-center gap-1.5 rounded text-sm font-semibold text-white/75 hover:text-white focus-visible:outline-2"
      >
        <ChevronLeftIcon className="size-4" />
        <span>Back to My Progress</span>
      </button>

      <div className="border-b border-white/10 pb-3">
        <h2 id="mobile-trends-heading" className="text-lg font-semibold text-white">
          Progress Trends
        </h2>
        <p className="mt-0.5 text-xs text-white/65">
          {PROGRESS_RANGE_LABELS[range]} · Body measurements &amp; exercise load progression
        </p>
      </div>

      <ProgressTrendsBody
        locale={locale}
        range={range}
        measurementsNewestFirst={measurementsNewestFirst}
        availableMetrics={availableMetrics}
        exerciseSeries={exerciseSeries}
        viewWidth={560}
      />
    </section>
  );
}
