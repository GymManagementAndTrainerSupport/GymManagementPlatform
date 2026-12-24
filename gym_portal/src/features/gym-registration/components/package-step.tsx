'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import {
  BranchCountFilter,
  supportsBranches,
  type PlatformPackage,
  type PricingDictionary,
} from '@/features/platform-packages/client';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import { localizedPath } from '@/shared/i18n/localized-path';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import type { RegisterDictionary } from './register-gym-form';

/**
 * Step 3: choose a platform package (not a membership plan). A compact radio list (price, limits,
 * AI) so the choice fits in view; the full comparison is one link away on /pricing. The branch
 * filter is the same as on /pricing and starts at the number of branches already entered.
 */
export function PackageStep({
  packages,
  selectedId,
  onSelect,
  branchCount,
  locale,
  t,
  pricing,
  error,
}: {
  packages: PlatformPackage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  branchCount: number;
  locale: Locale;
  t: RegisterDictionary;
  pricing: PricingDictionary;
  error?: string;
}) {
  const id = useId();
  const [branches, setBranches] = useState<number | null>(Math.max(1, branchCount));
  const visible =
    branches === null ? packages : packages.filter((pkg) => supportsBranches(pkg, branches));
  const selected = packages.find((pkg) => pkg.id === selectedId);
  const selectedHidden = selected && !visible.includes(selected);
  const card = pricing.card;
  const limit = (value: number | null) =>
    value === null ? card.unlimited : formatCount(value, locale);

  return (
    <div className="space-y-4">
      <BranchCountFilter
        value={branches}
        onChange={setBranches}
        t={pricing.filter}
        label={t.package.filterLabel}
        compact
      />
      {selectedHidden && (
        <p
          role="status"
          className="border-l-4 border-amber-400 bg-amber-400/10 px-4 py-3 text-sm text-amber-100"
        >
          {t.package.hidden
            .replace('{package}', selected.name)
            .replace('{max}', String(selected.maxBranches ?? ''))}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="border-l-4 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      )}
      {visible.length === 0 ? (
        <div className="border-l-brand-400 border border-l-4 border-white/10 bg-[#141414] px-6 py-8">
          <p className="font-heading text-xl text-white uppercase">
            {pricing.noMatch.title.replace('{count}', String(branches))}
          </p>
          <p className="mt-1 text-sm text-white/60">{pricing.noMatch.description}</p>
        </div>
      ) : (
        <fieldset aria-describedby={error ? `${id}-error` : undefined}>
          <legend className="sr-only">{t.package.title}</legend>
          <div className="space-y-3">
            {visible.map((pkg) => {
              const isSelected = pkg.id === selectedId;
              const ai =
                pkg.aiCapabilities.length > 0
                  ? `${card.aiTitle}: ${pkg.aiCapabilities.join(', ')}`
                  : card.noAi;
              return (
                <label
                  key={pkg.id}
                  className={`has-focus-visible:outline-brand-400 flex cursor-pointer gap-4 border bg-[#111] p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-safe:transition-colors ${isSelected ? 'border-brand-400 bg-brand-400/[0.06]' : 'border-white/10 hover:border-white/25'}`}
                >
                  <input
                    type="radio"
                    name={`${id}-package`}
                    value={pkg.id}
                    checked={isSelected}
                    onChange={() => onSelect(pkg.id)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 ${isSelected ? 'border-brand-400' : 'border-white/30'}`}
                  >
                    {isSelected && <span className="bg-brand-400 size-2.5 rounded-full" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span className="font-heading text-lg leading-tight font-medium tracking-[0.02em] text-white uppercase">
                        {pkg.name}
                        {pkg.isFeatured && (
                          <span className="text-brand-400 ml-2 align-middle font-sans text-[11px] font-bold tracking-[0.12em]">
                            {card.featured}
                          </span>
                        )}
                      </span>
                      <span className="text-white">
                        <span className="font-semibold">
                          {formatPrice(pkg.price, pkg.currency, locale)}
                        </span>{' '}
                        <span className="text-sm text-white/50">
                          {pricing.periods[pkg.billingPeriod]}
                        </span>
                      </span>
                    </span>
                    <span className="mt-1.5 block text-sm text-white/70">
                      {card.branches} {limit(pkg.maxBranches)} · {card.members}{' '}
                      {limit(pkg.maxMembers)} · {card.trainers} {limit(pkg.maxTrainers)}
                    </span>
                    <span className="mt-0.5 block text-sm text-white/45">{ai}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      <Link
        href={localizedPath(locale, publicRoutes.pricing)}
        target="_blank"
        className="text-brand-400 inline-flex min-h-11 items-center text-sm font-semibold hover:underline"
      >
        {t.package.compare}
      </Link>
    </div>
  );
}
