'use client';

import type { Locale } from '@/shared/i18n/config';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { formatPrice } from '@/shared/utils/format-price';

export function ReportMetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className={`${portalGlassPanel} rounded p-4 sm:p-5`}>
      <p className="text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-white/50">{hint}</p>}
    </div>
  );
}

export function ReportPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${portalGlassPanel} rounded p-5`}>
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-white/55">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export function ReportEmptyState({ message }: { message: string }) {
  return (
    <div className="border border-white/15 bg-black/25 px-5 py-10 text-center text-sm text-white/60">
      {message}
    </div>
  );
}

/**
 * Horizontal comparison bar chart for comparing metrics across gym branches without adding
 * an external charting dependency.
 */
export function ReportBarComparison({
  items,
  formatValue,
  secondaryLabel,
  accentClass = 'bg-brand-400',
  ariaLabel,
}: {
  items: Array<{
    id: string;
    label: string;
    value: number;
    secondaryText?: string;
  }>;
  formatValue: (value: number) => string;
  secondaryLabel?: string;
  accentClass?: string;
  ariaLabel: string;
}) {
  if (items.length === 0) {
    return <ReportEmptyState message="No branch data available for the selected range." />;
  }

  const maxValue = Math.max(1, ...items.map((item) => item.value));

  return (
    <ul aria-label={ariaLabel} className="space-y-4">
      {items.map((item) => {
        const widthPct = Math.max(2, Math.round((item.value / maxValue) * 100));
        return (
          <li key={item.id} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-white/90">{item.label}</span>
              <span className="text-white tabular-nums">
                <strong className="font-semibold">{formatValue(item.value)}</strong>
                {item.secondaryText && (
                  <span className="ml-2 text-white/50">
                    {secondaryLabel ? `${secondaryLabel}: ` : ''}
                    {item.secondaryText}
                  </span>
                )}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 ${accentClass}`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Stacked horizontal proportion bar showing Cash vs. Chapa revenue distribution.
 */
export function PaymentMethodSplitBar({
  cashRevenue,
  chapaRevenue,
  locale,
}: {
  cashRevenue: number;
  chapaRevenue: number;
  locale: Locale;
}) {
  const total = cashRevenue + chapaRevenue;
  if (total <= 0) {
    return <ReportEmptyState message="No revenue collected in the selected period." />;
  }

  const cashPct = Math.round((cashRevenue / total) * 100);
  const chapaPct = 100 - cashPct;

  return (
    <div className="space-y-4">
      <div
        role="img"
        aria-label={`Payment method distribution: Cash ${cashPct}%, Chapa ${chapaPct}%`}
        className="flex h-4 w-full overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full bg-amber-400" style={{ width: `${cashPct}%` }} />
        <div className="bg-brand-400 h-full" style={{ width: `${chapaPct}%` }} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 border border-white/10 bg-black/25 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-white/80">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-amber-400" />
            <span>Cash</span>
          </div>
          <div className="text-right text-xs tabular-nums">
            <p className="font-semibold text-white">{formatPrice(cashRevenue, 'ETB', locale)}</p>
            <p className="text-white/50">{cashPct}%</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border border-white/10 bg-black/25 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-white/80">
            <span aria-hidden="true" className="bg-brand-400 size-2.5 rounded-full" />
            <span>Chapa</span>
          </div>
          <div className="text-right text-xs tabular-nums">
            <p className="font-semibold text-white">{formatPrice(chapaRevenue, 'ETB', locale)}</p>
            <p className="text-white/50">{chapaPct}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}
