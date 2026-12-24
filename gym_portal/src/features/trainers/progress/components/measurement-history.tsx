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

const fmt = (value: number | null, unit: string) => (value === null ? '—' : `${value} ${unit}`);

/**
 * Lightweight SVG trend line rendered only when >= 2 numeric weight measurements exist.
 * Avoids decorative charts when records are missing.
 */
function WeightTrendChart({ recordsNewestFirst }: { recordsNewestFirst: BodyMeasurementRecord[] }) {
  const chronological = [...recordsNewestFirst]
    .reverse()
    .filter((r): r is BodyMeasurementRecord & { weightKg: number } => r.weightKg !== null);

  if (chronological.length < 2) return null;

  const width = 560;
  const height = 140;
  const padX = 28;
  const padY = 20;
  const weights = chronological.map((r) => r.weightKg);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const span = Math.max(1, maxW - minW);

  const points = chronological.map((record, index) => {
    const x =
      padX + (index / Math.max(1, chronological.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((record.weightKg - minW) / span) * (height - padY * 2);
    return { x, y, record };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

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
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Weight trend from ${chronological[0].weightKg} kg to ${chronological[chronological.length - 1].weightKg} kg`}
        className="h-36 w-full overflow-visible"
      >
        <line
          x1={padX}
          y1={padY}
          x2={width - padX}
          y2={padY}
          stroke="rgba(255,255,255,0.1)"
          strokeDasharray="3 3"
        />
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="rgba(255,255,255,0.1)"
          strokeDasharray="3 3"
        />
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          points={polyline}
          className="text-brand-400"
        />
        {points.map((point) => (
          <g key={point.record.id}>
            <circle
              cx={point.x}
              cy={point.y}
              r={4}
              fill="currentColor"
              className="text-brand-400"
            />
            <text
              x={point.x}
              y={point.y - 9}
              textAnchor="middle"
              fill="rgba(255,255,255,0.85)"
              fontSize={10}
            >
              {point.record.weightKg} kg
            </text>
            <text
              x={point.x}
              y={height - 3}
              textAnchor="middle"
              fill="rgba(255,255,255,0.5)"
              fontSize={9}
            >
              {shortDate.format(new Date(point.record.recordedAt))}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Recorded body measurements over time for the selected member. Read-only until measurement
 * write contracts are added to the backend.
 */
export function MeasurementHistory({
  measurements,
}: {
  measurements: BodyMeasurementRecord[];
}) {
  return (
    <section
      aria-labelledby="measurement-history-heading"
      className="mb-6 border border-white/15 bg-zinc-900/75 p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 id="measurement-history-heading" className="text-base font-semibold text-white">
            Measurement History
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            Recorded weight and body composition updates over time.
          </p>
        </div>
        <span className="text-xs text-white/55">
          {measurements.length} {measurements.length === 1 ? 'record' : 'records'}
        </span>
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
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {measurements.map((record) => (
                  <tr key={record.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-white">
                      {fullDate.format(new Date(record.recordedAt))}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-white tabular-nums">
                      {fmt(record.weightKg, 'kg')}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-white/85 tabular-nums">
                      {fmt(record.bodyFatPercent, '%')}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-white/85 tabular-nums">
                      {fmt(record.waistCm, 'cm')}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-white/85 tabular-nums">
                      {fmt(record.chestCm, 'cm')}
                    </td>
                    <td className="px-4 py-2.5 text-white/60">{record.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-white/10 border border-white/15 bg-black/40 sm:hidden">
            {measurements.map((record) => (
              <li key={record.id} className="px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  {fullDate.format(new Date(record.recordedAt))}
                </p>
                <p className="mt-1 text-xs text-white/85 tabular-nums">
                  Weight {fmt(record.weightKg, 'kg')} · Body fat {fmt(record.bodyFatPercent, '%')}
                </p>
                <p className="mt-0.5 text-xs text-white/65 tabular-nums">
                  Waist {fmt(record.waistCm, 'cm')} · Chest {fmt(record.chestCm, 'cm')}
                </p>
                {record.notes && <p className="mt-1 text-xs text-white/55">{record.notes}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
