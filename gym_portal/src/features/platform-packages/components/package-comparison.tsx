import type { Locale } from '@/shared/i18n/config';
import { CheckIcon } from '@/shared/ui/icons';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import type { PlatformPackage } from '../types';
import { limitLabel, type PricingDictionary } from './package-card';

type Row = { label: string; cells: React.ReactNode[] };

const unique = (lists: string[][]) => [...new Set(lists.flat())];

/**
 * Side-by-side comparison of the visible packages. Only rows backed by package data appear: AI
 * and feature rows are built from what the packages list, and the AI allowance row only when a
 * package specifies one. "Not specified" (missing) is kept apart from "Not included" and from 0.
 * Scrolls sideways on narrow screens with the feature column pinned.
 */
export function PackageComparison({
  packages,
  locale,
  t,
  periods,
}: {
  packages: PlatformPackage[];
  locale: Locale;
  t: PricingDictionary['compare'];
  periods: PricingDictionary['periods'];
}) {
  const yes = (
    <span className="text-brand-400 inline-flex items-center">
      <CheckIcon className="size-5" />
      <span className="sr-only">{t.included}</span>
    </span>
  );
  const no = (
    <span className="text-white/30">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{t.notIncluded}</span>
    </span>
  );
  const missing = <span className="text-white/40">{t.notSpecified}</span>;

  const base: Row[] = [
    {
      label: t.price,
      cells: packages.map((pkg) => (
        <span key={pkg.id}>
          <span className="font-heading text-xl text-white">
            {formatPrice(pkg.price, pkg.currency, locale)}
          </span>{' '}
          <span className="text-white/50">{periods[pkg.billingPeriod]}</span>
        </span>
      )),
    },
    {
      label: t.branches,
      cells: packages.map((pkg) => limitLabel(pkg.maxBranches, locale, t.unlimited)),
    },
    {
      label: t.members,
      cells: packages.map((pkg) => limitLabel(pkg.maxMembers, locale, t.unlimited)),
    },
    {
      label: t.trainers,
      cells: packages.map((pkg) => limitLabel(pkg.maxTrainers, locale, t.unlimited)),
    },
  ];
  const ai: Row[] = unique(packages.map((p) => p.aiCapabilities)).map((capability) => ({
    label: capability,
    cells: packages.map((pkg) => (pkg.aiCapabilities.includes(capability) ? yes : no)),
  }));
  if (packages.some((pkg) => pkg.aiMonthlyRequestLimit !== null)) {
    ai.push({
      label: t.aiRequests,
      cells: packages.map((pkg) =>
        pkg.aiMonthlyRequestLimit === null
          ? missing
          : pkg.aiMonthlyRequestLimit === 'unlimited'
            ? t.unlimited
            : formatCount(pkg.aiMonthlyRequestLimit, locale)
      ),
    });
  }
  const other: Row[] = unique(packages.map((p) => p.features)).map((feature) => ({
    label: feature,
    cells: packages.map((pkg) => (pkg.features.includes(feature) ? yes : no)),
  }));

  const group = (title: string | null, rows: Row[]) =>
    rows.length === 0 ? null : (
      <tbody key={title ?? 'base'}>
        {title && (
          <tr>
            <th
              scope="colgroup"
              colSpan={packages.length + 1}
              className="sticky left-0 bg-black pt-8 pb-3 text-left text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase"
            >
              {title}
            </th>
          </tr>
        )}
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-white/10">
            <th
              scope="row"
              className="sticky left-0 z-10 bg-black py-4 pr-6 text-left text-sm font-normal text-white/75"
            >
              {row.label}
            </th>
            {row.cells.map((cell, index) => (
              <td key={packages[index].id} className="px-4 py-4 text-sm text-white/85">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    );

  return (
    <div className="relative [scrollbar-width:thin] overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse">
        <caption className="sr-only">{t.caption}</caption>
        <thead>
          <tr className="border-b border-white/20">
            <th
              scope="col"
              className="sticky left-0 z-10 bg-black py-4 pr-6 text-left text-xs font-bold tracking-[0.14em] text-white/45 uppercase"
            >
              {t.feature}
            </th>
            {packages.map((pkg) => (
              <th
                key={pkg.id}
                scope="col"
                className="text-brand-400 px-4 py-4 text-left text-xs font-bold tracking-[0.14em] uppercase"
              >
                {pkg.name}
              </th>
            ))}
          </tr>
        </thead>
        {group(null, base)}
        {group(t.aiSection, ai)}
        {group(t.otherSection, other)}
      </table>
    </div>
  );
}
