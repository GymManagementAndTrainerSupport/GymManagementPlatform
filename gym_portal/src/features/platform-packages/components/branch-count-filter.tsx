'use client';

import { useId } from 'react';
import { MAX_BRANCH_FILTER, parseBranches } from '../lib/branches';
import type { PricingDictionary } from './package-card';

const fill = (template: string, count: number) => template.replace('{count}', String(count));
const stepClassName =
  'focus-visible:outline-brand-400 grid shrink-0 place-items-center border border-white/20 text-xl text-white hover:border-white/50 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-30';

/**
 * "How many branches?" stepper (FR-PKG-02), shared by the pricing page and gym registration.
 * `value` null means no filter. The caller decides where the value lives (URL, form state).
 * `compact`: a plain row with smaller controls, for tight spaces such as the registration form.
 */
export function BranchCountFilter({
  value,
  onChange,
  t,
  label = t.label,
  compact = false,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  t: PricingDictionary['filter'];
  label?: string;
  compact?: boolean;
}) {
  const step = `${stepClassName} ${compact ? 'size-10' : 'size-12'}`;
  const id = useId();
  const summary =
    value === null ? t.showingAll : value === 1 ? t.showingOne : fill(t.showingMany, value);

  return (
    <div
      className={
        compact
          ? 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2'
          : 'flex flex-col gap-4 border border-white/10 bg-[#111] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6'
      }
    >
      <div>
        <label
          htmlFor={`${id}-branches`}
          className={`block font-semibold text-white ${compact ? 'text-sm' : ''}`}
        >
          {label}
        </label>
        <p className="mt-1 text-sm text-white/55" aria-live="polite">
          {summary}
        </p>
      </div>
      <div className={`flex flex-wrap items-center ${compact ? 'gap-2' : 'gap-3'}`}>
        <div className="flex">
          <button
            type="button"
            aria-label={t.decrease}
            aria-controls={`${id}-branches`}
            disabled={value === null || value <= 1}
            onClick={() => onChange(value === null ? null : value - 1)}
            className={step}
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
            value={value ?? ''}
            onChange={(event) => onChange(parseBranches(event.target.value))}
            className={`focus-visible:border-brand-400 ${compact ? 'h-10 w-16' : 'h-12 w-20'} [appearance:textfield] border-y border-white/20 bg-black text-center text-lg text-white focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
          />
          <button
            type="button"
            aria-label={t.increase}
            aria-controls={`${id}-branches`}
            disabled={value !== null && value >= MAX_BRANCH_FILTER}
            onClick={() => onChange(value === null ? 1 : value + 1)}
            className={step}
          >
            +
          </button>
        </div>
        {value !== null && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 min-h-11 px-2 text-xs font-bold tracking-[0.12em] uppercase focus-visible:outline-2"
          >
            {t.clear}
          </button>
        )}
      </div>
    </div>
  );
}
