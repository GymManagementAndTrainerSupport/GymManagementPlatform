/**
 * Shared progress tracking time-range constants, filters, and delta formatting helpers
 * reused across Trainer and Member progress features.
 */

export type ProgressTimeRange = '30d' | '90d' | 'all';

export const PROGRESS_TIME_RANGES: readonly ProgressTimeRange[] = ['30d', '90d', 'all'];

export const PROGRESS_RANGE_LABELS: Record<ProgressTimeRange, string> = {
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All recorded',
};

const RANGE_DAYS: Record<Exclude<ProgressTimeRange, 'all'>, number> = {
  '30d': 30,
  '90d': 90,
};

export function isWithinProgressRange(
  isoDate: string,
  range: ProgressTimeRange,
  referenceDate: Date = new Date()
): boolean {
  if (range === 'all') return true;
  const cutoff = referenceDate.getTime() - RANGE_DAYS[range] * 86_400_000;
  return new Date(isoDate).getTime() >= cutoff;
}

export function formatMeasurementDelta(value: number | null, unit: string): string | null {
  if (value === null) return null;
  if (value === 0) return `0 ${unit}`;
  const sign = value > 0 ? '+' : '';
  return `${sign}${value}${unit === '%' ? '%' : ` ${unit}`}`;
}
