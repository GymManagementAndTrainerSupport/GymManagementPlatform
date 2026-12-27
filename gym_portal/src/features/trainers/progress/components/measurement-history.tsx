import { portalPrimaryButton } from '@/shared/layout/portal/portal-styles';
import { PencilIcon, PlusIcon } from '@/shared/ui/icons';
import { TrendLineChart, type TrendChartPoint } from '@/shared/ui/trend-line-chart';
import type { BodyMeasurementRecord } from '../types/member-progress.types';

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

const fullDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const fmt = (value: number | null | undefined, unit: string) =>
  value === null || value === undefined ? '—' : `${value} ${unit}`;

/**
 * Lightweight trend line rendered only when >= 2 active numeric weight measurements exist.
 * Reuses the shared animated TrendLineChart primitive.
 */
function WeightTrendChart({ recordsNewestFirst }: { recordsNewestFirst: BodyMeasurementRecord[] }) {
  const chronological = [...recordsNewestFirst]
    .reverse()
    .filter(
      (r): r is BodyMeasurementRecord & { weightKg: number } =>
        !r.supersededById && r.weightKg !== null
    );

  if (chronological.length < 2) return null;

  const points: TrendChartPoint[] = chronological.map((record) => ({
    id: record.id,
    label: shortDate.format(new Date(record.recordedAt)),
    fullDateLabel: fullDate.format(new Date(record.recordedAt)),
    value: record.weightKg,
    note: record.notes,
  }));

  return (
    <div className="mb-4 border border-white/15 bg-black/50 p-4">
      <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold tracking-[0.08em] text-white/75 uppercase">
          Weight Trend (kg)
        </span>
        <span className="text-white/55">
          {shortDate.format(new Date(chronological[0].recordedAt))} →{' '}
          {shortDate.format(new Date(chronological[chronological.length - 1].recordedAt))}
        </span>
      </div>
      <TrendLineChart
        points={points}
        unit="kg"
        height={145}
        ariaLabel={`Weight trend from ${chronological[0].weightKg} kg to ${chronological[chronological.length - 1].weightKg} kg`}
      />
    </div>
  );
}

/**
 * Recorded body measurements over time for the selected member. Supports adding measurements
 * and correcting wrong entries while preserving historical values (SRS FR-PRG-01/02/07).
 */
export function MeasurementHistory({
  measurements,
  onAddMeasurement,
  onCorrectMeasurement,
}: {
  measurements: BodyMeasurementRecord[];
  onAddMeasurement?: () => void;
  onCorrectMeasurement?: (record: BodyMeasurementRecord) => void;
}) {
  return (
    <section
      aria-labelledby="measurement-history-heading"
      className="mb-6 border border-white/15 bg-zinc-900/75 p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="measurement-history-heading" className="text-base font-semibold text-white">
            Measurement History
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            Recorded weight and body composition updates over time.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/55">
            {measurements.length} {measurements.length === 1 ? 'record' : 'records'}
          </span>
          {onAddMeasurement && (
            <button
              type="button"
              onClick={onAddMeasurement}
              className={`${portalPrimaryButton} h-9 rounded px-3 text-xs`}
            >
              <PlusIcon className="size-3.5" />
              Record Measurement
            </button>
          )}
        </div>
      </div>

      {measurements.length === 0 ? (
        <div className="border border-dashed border-white/20 bg-black/30 px-4 py-8 text-center">
          <p className="text-sm font-semibold text-white">No measurements recorded</p>
          <p className="mt-1 text-xs text-white/60">
            No body measurements were recorded for this member in the selected period.
          </p>
        </div>
      ) : (
        <>
          <WeightTrendChart recordsNewestFirst={measurements} />

          <div className="hidden overflow-x-auto border border-white/15 bg-black/40 sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 bg-black/60 text-[11px] tracking-[0.08em] text-white/70 uppercase">
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Weight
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
                    Notes
                  </th>
                  {onCorrectMeasurement && (
                    <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {measurements.map((record) => {
                  const isSuperseded = Boolean(record.supersededById);
                  const rowTone = isSuperseded ? 'text-white/40 line-through' : '';

                  return (
                    <tr key={record.id} className={isSuperseded ? 'bg-black/20' : undefined}>
                      <td className="px-4 py-2.5 whitespace-nowrap text-white">
                        <span className={rowTone}>
                          {fullDate.format(new Date(record.recordedAt))}
                        </span>
                        {isSuperseded && (
                          <span className="ml-2 inline-flex rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-white/55 uppercase">
                            Superseded
                          </span>
                        )}
                        {!isSuperseded && record.correctedFromId && (
                          <span className="border-brand-400/35 bg-brand-400/15 text-brand-300 ml-2 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                            Corrected
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-3 py-2.5 whitespace-nowrap tabular-nums ${isSuperseded ? rowTone : 'text-white'}`}
                      >
                        {fmt(record.weightKg, 'kg')}
                      </td>
                      <td
                        className={`px-3 py-2.5 whitespace-nowrap tabular-nums ${isSuperseded ? rowTone : 'text-white/85'}`}
                      >
                        {fmt(record.bodyFatPercent, '%')}
                      </td>
                      <td
                        className={`px-3 py-2.5 whitespace-nowrap tabular-nums ${isSuperseded ? rowTone : 'text-white/85'}`}
                      >
                        {fmt(record.waistCm, 'cm')}
                      </td>
                      <td
                        className={`px-3 py-2.5 whitespace-nowrap tabular-nums ${isSuperseded ? rowTone : 'text-white/85'}`}
                      >
                        {fmt(record.chestCm, 'cm')}
                      </td>
                      <td className="px-3 py-2.5 text-white/60">{record.notes ?? '—'}</td>
                      {onCorrectMeasurement && (
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          {isSuperseded ? (
                            <span className="text-[11px] text-white/40">Archived</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onCorrectMeasurement(record)}
                              aria-label={`Correct measurement from ${fullDate.format(new Date(record.recordedAt))}`}
                              className="focus-visible:outline-brand-400 inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/80 hover:border-white/35 hover:text-white focus-visible:outline-2"
                            >
                              <PencilIcon className="size-3" />
                              Edit
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-white/10 border border-white/15 bg-black/40 sm:hidden">
            {measurements.map((record) => {
              const isSuperseded = Boolean(record.supersededById);
              return (
                <li key={record.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm font-semibold ${isSuperseded ? 'text-white/45 line-through' : 'text-white'}`}
                    >
                      {fullDate.format(new Date(record.recordedAt))}
                    </p>
                    {isSuperseded ? (
                      <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-white/55 uppercase">
                        Superseded
                      </span>
                    ) : (
                      onCorrectMeasurement && (
                        <button
                          type="button"
                          onClick={() => onCorrectMeasurement(record)}
                          aria-label={`Correct measurement from ${fullDate.format(new Date(record.recordedAt))}`}
                          className="focus-visible:outline-brand-400 inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-xs text-white/80 hover:text-white focus-visible:outline-2"
                        >
                          <PencilIcon className="size-3" />
                          Edit
                        </button>
                      )
                    )}
                  </div>
                  <p
                    className={`mt-1 text-xs tabular-nums ${isSuperseded ? 'text-white/40 line-through' : 'text-white/85'}`}
                  >
                    Weight {fmt(record.weightKg, 'kg')} · Body fat {fmt(record.bodyFatPercent, '%')}
                  </p>
                  <p
                    className={`mt-0.5 text-xs tabular-nums ${isSuperseded ? 'text-white/35 line-through' : 'text-white/65'}`}
                  >
                    Waist {fmt(record.waistCm, 'cm')} · Chest {fmt(record.chestCm, 'cm')}
                  </p>
                  {record.notes && <p className="mt-1 text-xs text-white/55">{record.notes}</p>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
