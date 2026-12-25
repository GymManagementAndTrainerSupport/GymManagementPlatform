'use client';

import { useEffect, useState } from 'react';

type ProgressAccent = 'brand' | 'violet' | 'sky';

const ACCENT_TOKENS: Record<
  ProgressAccent,
  { stroke: string; textClass: string; glow: string }
> = {
  brand: {
    stroke: '#3ecf8e',
    textClass: 'text-[#3ecf8e]',
    glow: 'drop-shadow(0 0 8px rgba(62, 207, 142, 0.55))',
  },
  violet: {
    stroke: '#a855f7',
    textClass: 'text-purple-400',
    glow: 'drop-shadow(0 0 8px rgba(168, 85, 247, 0.55))',
  },
  sky: {
    stroke: '#38bdf8',
    textClass: 'text-sky-400',
    glow: 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.55))',
  },
};

function clampPercent(value: number, max: number): number {
  if (max <= 0 || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, (value / max) * 100));
}

/**
 * Reusable animated circular progress indicator with glowing stroke and leading marker.
 */
export function AnimatedProgressRing({
  value,
  max = 100,
  label,
  detail,
  accent = 'brand',
  size = 116,
  strokeWidth = 8,
  ariaLabel,
}: {
  value: number;
  max?: number;
  label: string;
  detail?: string;
  accent?: ProgressAccent;
  size?: number;
  strokeWidth?: number;
  ariaLabel?: string;
}) {
  const targetPercent = clampPercent(value, max);
  const [animatedPercent, setAnimatedPercent] = useState(0);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      const immediate = requestAnimationFrame(() => setAnimatedPercent(targetPercent));
      return () => cancelAnimationFrame(immediate);
    }

    let frameId = 0;
    const durationMs = 850;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / durationMs);
      // Cubic ease-out for a smooth finish at the target angle.
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setAnimatedPercent(targetPercent * eased);
      if (elapsed < 1) frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [targetPercent]);

  const tokens = ACCENT_TOKENS[accent];
  const center = size / 2;
  const radius = center - strokeWidth - 4;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, animatedPercent));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  // Start at 12 o'clock (-PI / 2) and sweep clockwise so the glowing dot tracks the arc head.
  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const dotX = center + radius * Math.cos(angleRad);
  const dotY = center + radius * Math.sin(angleRad);

  const displayedInteger = Math.round(clamped);

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel ?? `${label}: ${Math.round(targetPercent)}%`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(targetPercent)}
      className="flex flex-col items-center text-center"
    >
      <div className="relative grid place-items-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
        >
          {/* Base circular track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth={strokeWidth}
          />

          {/* Glowing animated arc */}
          {clamped > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={tokens.stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${center} ${center})`}
              style={{ filter: tokens.glow }}
            />
          )}

          {/* Leading white tip dot */}
          {clamped > 0 && (
            <circle
              cx={dotX}
              cy={dotY}
              r={strokeWidth * 0.48}
              fill="#ffffff"
              style={{ filter: 'drop-shadow(0 0 6px rgba(255, 255, 255, 0.9))' }}
            />
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`text-2xl leading-none font-semibold tracking-tight tabular-nums ${tokens.textClass}`}
          >
            {displayedInteger}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-white/60">%</span>
        </div>
      </div>

      <p className="mt-2 text-xs font-semibold tracking-[0.04em] text-white uppercase">{label}</p>
      {detail && <p className="mt-0.5 text-[11px] text-white/65">{detail}</p>}
    </div>
  );
}
