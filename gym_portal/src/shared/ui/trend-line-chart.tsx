'use client';

import { useEffect, useId, useState } from 'react';

export type TrendChartPoint = {
  id: string;
  label: string;
  fullDateLabel: string;
  value: number;
  note?: string | null;
};

type TrendAccent = 'brand' | 'sky' | 'violet';

const ACCENT_TOKENS: Record<TrendAccent, { stroke: string; dotClass: string }> = {
  brand: { stroke: '#3ecf8e', dotClass: 'text-brand-400' },
  sky: { stroke: '#38bdf8', dotClass: 'text-sky-400' },
  violet: { stroke: '#a855f7', dotClass: 'text-purple-400' },
};

function formatTickValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * Reusable animated SVG line chart with soft area fill and hover/focus point tooltips.
 * Should only be rendered when 2 or more data points exist.
 */
export function TrendLineChart({
  points,
  unit,
  ariaLabel,
  accent = 'brand',
  height = 176,
  viewWidth = 560,
}: {
  points: TrendChartPoint[];
  unit: string;
  ariaLabel: string;
  accent?: TrendAccent;
  height?: number;
  viewWidth?: number;
}) {
  const gradientId = useId();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const id = requestAnimationFrame(() => setDrawn(true));
      return () => cancelAnimationFrame(id);
    }
    const resetId = requestAnimationFrame(() => setDrawn(false));
    const drawId = requestAnimationFrame(() => setDrawn(true));
    return () => {
      cancelAnimationFrame(resetId);
      cancelAnimationFrame(drawId);
    };
  }, [points]);

  if (points.length < 2) return null;

  const width = viewWidth;
  const padLeft = 42;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const rawSpan = maxVal - minVal;
  const padding = rawSpan === 0 ? Math.max(1, Math.abs(maxVal) * 0.05) : rawSpan * 0.14;
  const yMin = minVal - padding;
  const yMax = maxVal + padding;
  const ySpan = Math.max(0.1, yMax - yMin);

  const coords = points.map((point, index) => {
    const x = padLeft + (index / Math.max(1, points.length - 1)) * plotW;
    const y = padTop + plotH - ((point.value - yMin) / ySpan) * plotH;
    return { ...point, x, y, index };
  });

  const polylinePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = `M ${first.x.toFixed(1)},${(padTop + plotH).toFixed(1)} L ${coords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' L ')} L ${last.x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

  // Approximate path length for subtle stroke draw animation
  let totalLength = 0;
  for (let i = 1; i < coords.length; i++) {
    const dx = coords[i].x - coords[i - 1].x;
    const dy = coords[i].y - coords[i - 1].y;
    totalLength += Math.hypot(dx, dy);
  }
  const dashLength = Math.max(1, Math.ceil(totalLength));

  const midValue = (minVal + maxVal) / 2;
  const yTicks = [
    { val: maxVal, y: padTop + plotH - ((maxVal - yMin) / ySpan) * plotH },
    ...(rawSpan > 0
      ? [{ val: midValue, y: padTop + plotH - ((midValue - yMin) / ySpan) * plotH }]
      : []),
    ...(rawSpan > 0
      ? [{ val: minVal, y: padTop + plotH - ((minVal - yMin) / ySpan) * plotH }]
      : []),
  ];

  // Show at most ~5 evenly spaced X labels so dates never overlap on crowded histories.
  const maxXLabels = 5;
  const labelIndices = new Set<number>([0, coords.length - 1]);
  if (coords.length <= maxXLabels) {
    coords.forEach((c) => labelIndices.add(c.index));
  } else {
    const step = (coords.length - 1) / (maxXLabels - 1);
    for (let i = 1; i < maxXLabels - 1; i++) {
      labelIndices.add(Math.round(i * step));
    }
  }

  const activePoint = hoveredId ? (coords.find((c) => c.id === hoveredId) ?? null) : null;
  const tokens = ACCENT_TOKENS[accent];
  const unitSuffix = unit === '%' ? '%' : ` ${unit}`;

  return (
    <div className="relative">
      {activePoint && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute top-0 right-0 z-10 rounded border border-white/20 bg-zinc-950/90 px-2.5 py-1 text-right shadow-lg backdrop-blur-sm"
        >
          <p className="text-[11px] font-semibold text-white tabular-nums">
            {formatTickValue(activePoint.value)}
            {unitSuffix}
          </p>
          <p className="text-[10px] text-white/65">{activePoint.fullDateLabel}</p>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="w-full overflow-visible select-none"
        style={{ height }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tokens.stroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor={tokens.stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => (
          <g key={`ytick-${idx}`}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="rgba(255,255,255,0.1)"
              strokeDasharray="3 3"
            />
            <text
              x={padLeft - 8}
              y={tick.y + 3.5}
              textAnchor="end"
              fill="rgba(255,255,255,0.5)"
              fontSize={10}
            >
              {formatTickValue(tick.val)}
            </text>
          </g>
        ))}

        <path
          d={areaPath}
          fill={`url(#${gradientId})`}
          className="motion-safe:transition-opacity motion-safe:duration-500"
          style={{ opacity: drawn ? 1 : 0 }}
        />

        <polyline
          fill="none"
          stroke={tokens.stroke}
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
          strokeDasharray={dashLength}
          strokeDashoffset={drawn ? 0 : dashLength}
          className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700 motion-safe:ease-out"
        />

        {coords.map((point) => {
          const isActive = activePoint?.id === point.id;
          return (
            <g key={point.id}>
              {isActive && (
                <line
                  x1={point.x}
                  y1={padTop}
                  x2={point.x}
                  y2={padTop + plotH}
                  stroke="rgba(255,255,255,0.22)"
                  strokeDasharray="2 2"
                />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={isActive ? 5.5 : 4}
                fill={isActive ? '#ffffff' : tokens.stroke}
                stroke={tokens.stroke}
                strokeWidth={isActive ? 2.5 : 0}
                className="cursor-pointer motion-safe:transition-all"
              />
              {/* Invisible generous hit target for pointer & keyboard focus */}
              <circle
                cx={point.x}
                cy={point.y}
                r={14}
                fill="transparent"
                tabIndex={0}
                aria-label={`${point.fullDateLabel}: ${formatTickValue(point.value)}${unitSuffix}`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setHoveredId(point.id)}
                onMouseLeave={() => setHoveredId((curr) => (curr === point.id ? null : curr))}
                onFocus={() => setHoveredId(point.id)}
                onBlur={() => setHoveredId((curr) => (curr === point.id ? null : curr))}
              />
              {labelIndices.has(point.index) && (
                <text
                  x={point.x}
                  y={height - 5}
                  textAnchor={
                    point.index === 0
                      ? 'start'
                      : point.index === coords.length - 1
                        ? 'end'
                        : 'middle'
                  }
                  fill="rgba(255,255,255,0.55)"
                  fontSize={10}
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
