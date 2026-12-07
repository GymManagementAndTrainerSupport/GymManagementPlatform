'use client';

import { useSearchParams } from 'next/navigation';
import { useId } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { buttonClassName } from '@/shared/ui/button';
import { MAX_BRANCH_FILTER, parseBranches, supportsBranches } from '../lib/branches';
import type { PlatformPackage } from '../types';
import { PackageCard, type PricingDictionary } from './package-card';
import { PackageComparison } from './package-comparison';

const fill = (template: string, count: number) => template.replace('{count}', String(count));

/** Writes the branch filter to the URL (shareable) without a server round trip. */
function setBranches(value: number | null) {
  const params = new URLSearchParams(window.location.search);
  if (value === null) params.delete('branches');
  else params.set('branches', String(value));
  const search = params.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
}

const stepClassName =
  'focus-visible:outline-brand-400 grid size-12 shrink-0 place-items-center border border-white/20 text-xl text-white hover:border-white/50 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-30';

/**
 * Package cards with the branch-count filter (FR-PKG-02) and a comparison of the visible packages.
 * The filter uses each package's configured branch limit only: a package is shown when its limit
 * is at least the requested count, or explicitly unlimited.
 */
export function PricingCatalog({
  packages,
  locale,
  t,
}: {
  packages: PlatformPackage[];
  locale: Locale;
  t: PricingDictionary;
}) {
  const id = useId();
  const branches = parseBranches(useSearchParams().get('branches'));
  const visible =
    branches === null ? packages : packages.filter((pkg) => supportsBranches(pkg, branches));
  const summary =
    branches === null
      ? t.filter.showingAll
      : branches === 1
        ? t.filter.showingOne
        : fill(t.filter.showingMany, branches);

  return (
    <>
      <div className="flex flex-col gap-4 border border-white/10 bg-[#111] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <label htmlFor={`${id}-branches`} className="block font-semibold text-white">
            {t.filter.label}
          </label>
          <p className="mt-1 text-sm text-white/55" aria-live="polite">
            {summary}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex">
            <button
              type="button"
              aria-label={t.filter.decrease}
              aria-controls={`${id}-branches`}
              disabled={branches === null || branches <= 1}
              onClick={() => setBranches(branches === null ? null : branches - 1)}
              className={stepClassName}
            >
              −
            </button>
            <input
              id={`${id}-branches`}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_BRANCH_FILTER}
              placeholder="–"
              value={branches ?? ''}
              onChange={(event) => setBranches(parseBranches(event.target.value))}
              className="focus-visible:border-brand-400 h-12 w-20 [appearance:textfield] border-y border-white/20 bg-black text-center text-lg text-white focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              aria-label={t.filter.increase}
              aria-controls={`${id}-branches`}
              disabled={branches !== null && branches >= MAX_BRANCH_FILTER}
              onClick={() => setBranches(branches === null ? 1 : branches + 1)}
              className={stepClassName}
            >
              +
            </button>
          </div>
          {branches !== null && (
            <button
              type="button"
              onClick={() => setBranches(null)}
              className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 min-h-11 px-2 text-xs font-bold tracking-[0.12em] uppercase focus-visible:outline-2"
            >
              {t.filter.clear}
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="border-l-brand-400 mt-10 flex flex-col items-start gap-5 border border-l-4 border-white/10 bg-[#141414] px-6 py-10 sm:px-8">
          <div>
            <h2 className="font-heading text-2xl font-medium tracking-[0.03em] text-white uppercase">
              {fill(t.noMatch.title, branches ?? 0)}
            </h2>
            <p className="mt-1.5 text-sm text-white/60">{t.noMatch.description}</p>
          </div>
          <button
            type="button"
            onClick={() => setBranches(null)}
            className={buttonClassName({ variant: 'brandOutline', size: 'md' })}
          >
            {t.noMatch.clear}
          </button>
        </div>
      ) : (
        <>
          <ul
            aria-label={t.listLabel}
            className="mt-12 grid grid-cols-1 gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3"
          >
            {visible.map((pkg) => (
              <li key={pkg.id}>
                <PackageCard
                  pkg={pkg}
                  locale={locale}
                  t={t.card}
                  periods={t.periods}
                  headingLevel="h2"
                />
              </li>
            ))}
          </ul>
          {visible.length > 1 && (
            <section aria-labelledby={`${id}-compare`} className="mt-20">
              <h2
                id={`${id}-compare`}
                className="font-heading text-3xl font-medium tracking-[0.02em] text-white uppercase sm:text-4xl"
              >
                {t.compare.title}
              </h2>
              <div className="mt-6">
                <PackageComparison
                  packages={visible}
                  locale={locale}
                  t={t.compare}
                  periods={t.periods}
                />
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
