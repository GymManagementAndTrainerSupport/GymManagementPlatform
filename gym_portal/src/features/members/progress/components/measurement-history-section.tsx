'use client';

import { useEffect, useId, useRef } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalPrimaryButton } from '@/shared/layout/portal/portal-styles';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { PROGRESS_RANGE_LABELS, type ProgressTimeRange } from '@/shared/utils/progress-metrics';
import { computeRecordDelta, formatRecordDelta } from '../lib/progress-calculations';
import type { MemberBodyMeasurementRecord } from '../types/member-progress.types';

const fmtMetric = (value: number | null, unit: string) =>
  value === null ? '—' : `${value.toFixed(1)}${unit === '%' ? '%' : ` ${unit}`}`;

function DeltaBadge({ delta, unit }: { delta: number | null; unit: string }) {
  const formatted = formatRecordDelta(delta, unit);
  if (formatted === null) return <span className="text-xs text-white/45">—</span>;
  if (delta === 0) {
    return <span className="text-xs text-white/60 tabular-nums">Unchanged</span>;
  }
  const arrow = delta && delta > 0 ? '↑' : '↓';
  const tone = delta && delta < 0 ? 'text-brand-300' : 'text-sky-300';
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${tone}`}>
      <span aria-hidden="true">{arrow}</span>
      <span>{formatted}</span>
    </span>
  );
}

function RecorderTag({ role }: { role: 'TRAINER' | 'MEMBER' }) {
  return (
    <span
      className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
        role === 'TRAINER'
          ? 'border-white/20 bg-white/10 text-white/80'
          : 'border-brand-400/35 bg-brand-400/15 text-brand-300'
      }`}
    >
      {role === 'TRAINER' ? 'Trainer' : 'Self'}
    </span>
  );
}

function usePreviousLookup(allMeasurementsNewestFirst: MemberBodyMeasurementRecord[]) {
  const indexById = new Map(allMeasurementsNewestFirst.map((m, idx) => [m.id, idx]));
  return (record: MemberBodyMeasurementRecord): MemberBodyMeasurementRecord | null => {
    const idx = indexById.get(record.id);
    if (idx === undefined) return null;
    return allMeasurementsNewestFirst[idx + 1] ?? null;
  };
}

/**
 * Compact Measurement History entry strip rendered on My Progress.
 * Opens the full history inside a modal on `md+` screens and a dedicated full page on `< md`.
 */
export function MeasurementHistoryTrigger({
  locale,
  range,
  measurementsInRange,
  allMeasurementsNewestFirst,
  onOpenHistory,
}: {
  locale: Locale;
  range: ProgressTimeRange;
  measurementsInRange: MemberBodyMeasurementRecord[];
  allMeasurementsNewestFirst: MemberBodyMeasurementRecord[];
  onOpenHistory: () => void;
}) {
  const getPrev = usePreviousLookup(allMeasurementsNewestFirst);
  const latest = measurementsInRange[0] ?? null;
  const prev = latest ? getPrev(latest) : null;
  const latestWeightDelta = latest
    ? computeRecordDelta(latest.weightKg, prev?.weightKg ?? null)
    : null;
  const totalCount = measurementsInRange.length;

  return (
    <section
      aria-labelledby="measurement-history-heading"
      className="border-t border-white/10 pt-4"
    >
      <button
        type="button"
        onClick={onOpenHistory}
        className="focus-visible:outline-brand-400 group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-4 rounded px-2 py-2.5 text-left hover:bg-white/[0.04] focus-visible:outline-2 motion-safe:transition-colors"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2
              id="measurement-history-heading"
              className="text-base font-semibold tracking-tight text-white"
            >
              Measurement History
            </h2>
            <span className="text-xs font-medium text-white/55 tabular-nums">({totalCount})</span>
          </div>
          {latest ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/70 tabular-nums">
              <span>Latest: {formatShortDate(latest.recordedAt, locale)}</span>
              {latest.weightKg !== null && (
                <>
                  <span aria-hidden="true" className="text-white/35">
                    ·
                  </span>
                  <span className="font-medium text-white">{fmtMetric(latest.weightKg, 'kg')}</span>
                  {latestWeightDelta !== null && <DeltaBadge delta={latestWeightDelta} unit="kg" />}
                </>
              )}
              {latest.bodyFatPercent !== null && (
                <>
                  <span aria-hidden="true" className="text-white/35">
                    ·
                  </span>
                  <span>{fmtMetric(latest.bodyFatPercent, '%')} body fat</span>
                </>
              )}
              <span aria-hidden="true" className="text-white/35">
                ·
              </span>
              <RecorderTag role={latest.recordedByRole} />
            </div>
          ) : (
            <p className="mt-0.5 text-xs text-white/60">
              No measurements recorded in {PROGRESS_RANGE_LABELS[range].toLowerCase()}.
            </p>
          )}
        </div>

        <ChevronRightIcon
          strokeWidth={2}
          className="group-hover:text-brand-300 size-6 shrink-0 text-white/75 group-hover:translate-x-1 motion-safe:transition-all sm:size-7"
        />
      </button>
    </section>
  );
}

function MeasurementHistoryRecords({
  locale,
  measurementsInRange,
  allMeasurementsNewestFirst,
  onOpenRecordModal,
}: {
  locale: Locale;
  measurementsInRange: MemberBodyMeasurementRecord[];
  allMeasurementsNewestFirst: MemberBodyMeasurementRecord[];
  onOpenRecordModal: () => void;
}) {
  const getPreviousRecord = usePreviousLookup(allMeasurementsNewestFirst);

  if (measurementsInRange.length === 0) {
    return (
      <div className="rounded border border-dashed border-white/20 bg-black/30 px-4 py-10 text-center">
        <p className="text-sm font-semibold text-white">No measurements in this period</p>
        <p className="mt-1 text-xs text-white/65">
          Switch to a wider time range or record a new body measurement.
        </p>
        <button
          type="button"
          onClick={onOpenRecordModal}
          className={`${portalPrimaryButton} mt-4 h-9 rounded px-3 text-xs`}
        >
          <PlusIcon className="size-3.5" />
          Record Measurement
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded border border-white/15 bg-black/40 md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/15 bg-black/60 text-[11px] tracking-[0.08em] text-white/65 uppercase">
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Date
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Weight
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Vs Previous
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Body Fat
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Waist
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Chest
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Recorded By
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Notes
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {measurementsInRange.map((record) => {
              const prev = getPreviousRecord(record);
              const weightDelta = computeRecordDelta(record.weightKg, prev?.weightKg ?? null);
              const waistDelta = computeRecordDelta(record.waistCm, prev?.waistCm ?? null);

              return (
                <tr key={record.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-white tabular-nums">
                    {formatShortDate(record.recordedAt, locale)}
                  </td>
                  <td className="px-3 py-3 font-medium whitespace-nowrap text-white tabular-nums">
                    {fmtMetric(record.weightKg, 'kg')}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <DeltaBadge delta={weightDelta} unit="kg" />
                      {waistDelta !== null && (
                        <span className="text-[11px] text-white/55 tabular-nums">
                          Waist {formatRecordDelta(waistDelta, 'cm')}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-white/85 tabular-nums">
                    {fmtMetric(record.bodyFatPercent, '%')}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-white/85 tabular-nums">
                    {fmtMetric(record.waistCm, 'cm')}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-white/85 tabular-nums">
                    {fmtMetric(record.chestCm, 'cm')}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <RecorderTag role={record.recordedByRole} />
                  </td>
                  <td className="px-4 py-3 text-xs text-white/60">{record.notes ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-white/10 rounded border border-white/15 bg-black/40 md:hidden">
        {measurementsInRange.map((record) => {
          const prev = getPreviousRecord(record);
          const weightDelta = computeRecordDelta(record.weightKg, prev?.weightKg ?? null);
          return (
            <li key={record.id} className="px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white tabular-nums">
                  {formatShortDate(record.recordedAt, locale)}
                </span>
                <RecorderTag role={record.recordedByRole} />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85 tabular-nums">
                <span>Weight: {fmtMetric(record.weightKg, 'kg')}</span>
                <DeltaBadge delta={weightDelta} unit="kg" />
              </div>
              <p className="mt-1 text-xs text-white/65 tabular-nums">
                Body fat {fmtMetric(record.bodyFatPercent, '%')} · Waist{' '}
                {fmtMetric(record.waistCm, 'cm')} · Chest {fmtMetric(record.chestCm, 'cm')}
              </p>
              {(record.hipsCm !== null || record.armCm !== null || record.thighCm !== null) && (
                <p className="mt-0.5 text-xs text-white/55 tabular-nums">
                  Hips {fmtMetric(record.hipsCm, 'cm')} · Arm {fmtMetric(record.armCm, 'cm')} ·
                  Thigh {fmtMetric(record.thighCm, 'cm')}
                </p>
              )}
              {record.notes && <p className="mt-1.5 text-xs text-white/55">{record.notes}</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Desktop (`md+`) top-layer modal displaying the full Measurement History table. */
export function MeasurementHistoryModal({
  open,
  locale,
  range,
  measurementsInRange,
  allMeasurementsNewestFirst,
  onClose,
  onOpenRecordModal,
}: {
  open: boolean;
  locale: Locale;
  range: ProgressTimeRange;
  measurementsInRange: MemberBodyMeasurementRecord[];
  allMeasurementsNewestFirst: MemberBodyMeasurementRecord[];
  onClose: () => void;
  onOpenRecordModal: () => void;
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-white">
              Measurement History
            </h2>
            <p className="mt-0.5 text-xs text-white/65">
              {PROGRESS_RANGE_LABELS[range]} · Trainer assessments and self-recorded body metrics.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenRecordModal}
              className={`${portalPrimaryButton} h-9 rounded px-3 text-xs`}
            >
              <PlusIcon className="size-3.5" />
              Record Measurement
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close measurement history"
              className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>
        </div>

        <MeasurementHistoryRecords
          locale={locale}
          measurementsInRange={measurementsInRange}
          allMeasurementsNewestFirst={allMeasurementsNewestFirst}
          onOpenRecordModal={onOpenRecordModal}
        />
      </div>
    </dialog>
  );
}

/** Small-screen (`< md`) dedicated full-page Measurement History view with back button. */
export function MeasurementHistoryFullPage({
  locale,
  range,
  measurementsInRange,
  allMeasurementsNewestFirst,
  onBack,
  onOpenRecordModal,
}: {
  locale: Locale;
  range: ProgressTimeRange;
  measurementsInRange: MemberBodyMeasurementRecord[];
  allMeasurementsNewestFirst: MemberBodyMeasurementRecord[];
  onBack: () => void;
  onOpenRecordModal: () => void;
}) {
  return (
    <section aria-labelledby="mobile-history-heading" className="space-y-4 py-1">
      <button
        type="button"
        onClick={onBack}
        className="focus-visible:outline-brand-400 inline-flex min-h-10 items-center gap-1.5 rounded text-sm font-semibold text-white/75 hover:text-white focus-visible:outline-2"
      >
        <ChevronLeftIcon className="size-4" />
        <span>Back to My Progress</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h2 id="mobile-history-heading" className="text-lg font-semibold text-white">
            Measurement History
          </h2>
          <p className="mt-0.5 text-xs text-white/65">
            {PROGRESS_RANGE_LABELS[range]} · {measurementsInRange.length}{' '}
            {measurementsInRange.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRecordModal}
          className={`${portalPrimaryButton} h-9 rounded px-3 text-xs`}
        >
          <PlusIcon className="size-3.5" />
          Record Measurement
        </button>
      </div>

      <MeasurementHistoryRecords
        locale={locale}
        measurementsInRange={measurementsInRange}
        allMeasurementsNewestFirst={allMeasurementsNewestFirst}
        onOpenRecordModal={onOpenRecordModal}
      />
    </section>
  );
}
