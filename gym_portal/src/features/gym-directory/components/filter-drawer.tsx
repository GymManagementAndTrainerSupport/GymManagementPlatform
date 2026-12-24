'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CloseIcon } from '@/shared/ui/icons';
import { buttonClassName } from '@/shared/ui/button';
import type { GeolocationStatus } from '../hooks/use-geolocation';
import { useDebouncedCallback } from '../hooks/use-debounced-callback';
import { fill } from '../lib/format';
import { RADIUS_OPTIONS_KM } from '../lib/query';
import type { DirectoryFilterOptions, DirectoryQuery, Option, PricePeriod } from '../types';
import type { GymsDictionary } from './gym-card';

const fieldClassName =
  'h-12 w-full border border-white/15 bg-black px-3 text-[15px] text-white focus-visible:border-brand-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-white/35';
const checkboxClassName =
  'accent-brand-400 focus-visible:outline-brand-400 size-4 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2';

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-t border-white/10 px-6 py-6">
      <legend className="sr-only">{title}</legend>
      <p
        aria-hidden="true"
        className="text-brand-400 text-xs font-bold tracking-[0.16em] uppercase"
      >
        {title}
      </p>
      {hint && <p className="mt-1.5 text-sm text-white/50">{hint}</p>}
      <div className="mt-4">{children}</div>
    </fieldset>
  );
}

function CheckboxList({
  options,
  selected,
  onChange,
}: {
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <ul className="grid gap-x-4 sm:grid-cols-2">
      {options.map((option) => (
        <li key={option.id}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-white/80 hover:text-white">
            <input
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, option.id]
                    : selected.filter((id) => id !== option.id)
                )
              }
              className={checkboxClassName}
            />
            {option.name}
          </label>
        </li>
      ))}
    </ul>
  );
}

const toText = (value: number | null) => (value === null ? '' : String(value));
const toNumber = (value: string) =>
  value.trim() === '' || Number.isNaN(Number(value)) ? null : Math.max(0, Number(value));

/** Minimum and maximum price, applied after typing pauses. Re-syncs when chips change the query. */
function PriceRange({
  query,
  update,
  t,
}: {
  query: DirectoryQuery;
  update: (patch: Partial<DirectoryQuery>) => void;
  t: GymsDictionary;
}) {
  const id = useId();
  const [draft, setDraft] = useState({ min: toText(query.minPrice), max: toText(query.maxPrice) });
  const [synced, setSynced] = useState({ min: query.minPrice, max: query.maxPrice });
  if (synced.min !== query.minPrice || synced.max !== query.maxPrice) {
    setSynced({ min: query.minPrice, max: query.maxPrice });
    setDraft({ min: toText(query.minPrice), max: toText(query.maxPrice) });
  }
  const min = toNumber(draft.min);
  const max = toNumber(draft.max);
  const invalid = min !== null && max !== null && min > max;
  const apply = useDebouncedCallback(
    (next: { minPrice: number | null; maxPrice: number | null }) => update(next),
    600
  );

  const change = (key: 'min' | 'max', value: string) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    const nextMin = toNumber(next.min);
    const nextMax = toNumber(next.max);
    if (nextMin !== null && nextMax !== null && nextMin > nextMax) return;
    apply.run({ minPrice: nextMin, maxPrice: nextMax });
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {(['min', 'max'] as const).map((key) => (
          <label key={key} className="block">
            <span className="text-sm text-white/70">
              {key === 'min' ? t.filters.min : t.filters.max}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={50}
              value={draft[key]}
              onChange={(event) => change(key, event.target.value)}
              onBlur={apply.flush}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              className={`${fieldClassName} mt-1.5`}
            />
          </label>
        ))}
      </div>
      <p id={`${id}-error`} role="alert" className="mt-2 min-h-5 text-sm text-red-300">
        {invalid ? t.filters.priceError : ''}
      </p>
    </div>
  );
}

export function FilterDrawer({
  open,
  onClose,
  query,
  update,
  options,
  onRetryOptions,
  location,
  onRequestLocation,
  onClearAll,
  t,
}: {
  open: boolean;
  onClose: () => void;
  query: DirectoryQuery;
  update: (patch: Partial<DirectoryQuery>) => void;
  options: DirectoryFilterOptions | null;
  onRetryOptions: () => void;
  location: GeolocationStatus;
  onRequestLocation: () => void;
  onClearAll: () => void;
  t: GymsDictionary;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const cities = options?.cities ?? [];
  const city = cities.find((entry) => entry.id === query.city || entry.name === query.city);
  const hasLocation = location === 'granted';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const period = (value: PricePeriod) => update({ period: value });

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-md overflow-hidden bg-[#0e0e0e] p-0 text-white backdrop:bg-black/70 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <h2 id={titleId} className="font-heading text-2xl font-medium tracking-[0.03em] uppercase">
          {t.filters.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.filters.close}
          className="focus-visible:outline-brand-400 grid size-11 place-items-center border border-white/15 hover:bg-white/5 focus-visible:outline-2"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        {!options && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 px-6 py-4 text-sm text-white/70"
          >
            {t.filters.optionsError}
            <button
              type="button"
              onClick={onRetryOptions}
              className="text-brand-400 font-bold underline-offset-4 hover:underline"
            >
              {t.filters.retry}
            </button>
          </div>
        )}

        <Section title={t.filters.location}>
          <div className="grid gap-4">
            <label className="block">
              <span className="text-sm text-white/70">{t.filters.city}</span>
              <select
                value={city?.id ?? ''}
                onChange={(event) => update({ city: event.target.value || null, area: null })}
                disabled={!options}
                className={`${fieldClassName} mt-1.5`}
              >
                <option value="">{t.filters.anyCity}</option>
                {cities.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-white/70">{t.filters.area}</span>
              <select
                value={query.area ?? ''}
                onChange={(event) => update({ area: event.target.value || null })}
                disabled={!city}
                className={`${fieldClassName} mt-1.5`}
              >
                <option value="">{city ? t.filters.anyArea : t.filters.chooseCity}</option>
                {city?.areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Section>

        <Section title={t.filters.distance} hint={t.filters.distanceHint}>
          {!hasLocation && (
            <button
              type="button"
              onClick={onRequestLocation}
              disabled={location === 'locating'}
              className={buttonClassName({
                variant: 'brandOutline',
                size: 'sm',
                className: 'mb-3',
              })}
            >
              {t.filters.useLocation}
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            {[null, ...RADIUS_OPTIONS_KM].map((km) => (
              <label
                key={km ?? 'any'}
                className={hasLocation ? 'cursor-pointer' : 'cursor-not-allowed'}
              >
                <input
                  type="radio"
                  name="radius"
                  checked={query.radiusKm === km}
                  disabled={!hasLocation}
                  onChange={() => update({ radiusKm: km })}
                  className="peer sr-only"
                />
                <span className="peer-checked:border-brand-400 peer-checked:bg-brand-400 peer-focus-visible:outline-brand-400 flex h-10 items-center border border-white/15 px-3.5 text-sm text-white/80 peer-checked:text-black peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:text-white/30">
                  {km === null ? t.filters.anyDistance : fill(t.filters.withinKm, { km })}
                </span>
              </label>
            ))}
          </div>
        </Section>

        <Section
          title={t.filters.price}
          hint={fill(t.filters.priceHint, {
            currency: options?.currency ?? '',
            period: t.periods[query.period],
          })}
        >
          <div
            role="radiogroup"
            aria-label={t.filters.period}
            className="mb-4 grid grid-cols-2 border border-white/15 p-1"
          >
            {(['month', 'year'] as const).map((value) => (
              <label key={value} className="cursor-pointer">
                <input
                  type="radio"
                  name="period"
                  checked={query.period === value}
                  onChange={() => period(value)}
                  className="peer sr-only"
                />
                <span className="peer-checked:bg-brand-400 peer-focus-visible:outline-brand-400 flex h-10 items-center justify-center text-[13px] font-bold tracking-[0.1em] text-white/70 uppercase peer-checked:text-black peer-focus-visible:outline-2">
                  {t.periodTabs[value]}
                </span>
              </label>
            ))}
          </div>
          <PriceRange query={query} update={update} t={t} />
        </Section>

        {options && options.equipment.length > 0 && (
          <Section title={t.filters.equipment}>
            <CheckboxList
              options={options.equipment}
              selected={query.equipment}
              onChange={(equipment) => update({ equipment })}
            />
          </Section>
        )}
        {options && options.muscleGroups.length > 0 && (
          <Section title={t.filters.muscleGroups} hint={t.filters.muscleHint}>
            <CheckboxList
              options={options.muscleGroups}
              selected={query.muscleGroups}
              onChange={(muscleGroups) => update({ muscleGroups })}
            />
          </Section>
        )}
        {options && options.services.length > 0 && (
          <Section title={t.filters.services}>
            <CheckboxList
              options={options.services}
              selected={query.services}
              onChange={(services) => update({ services })}
            />
          </Section>
        )}

        <Section title={t.filters.availability}>
          <div className="space-y-3">
            {(
              [
                ['openNow', t.filters.openNow, t.filters.openNowHint],
                ['allBranchPlans', t.filters.allBranchPlans, t.filters.allBranchPlansHint],
              ] as const
            ).map(([key, label, hint]) => (
              <label key={key} className="flex cursor-pointer gap-3">
                <input
                  type="checkbox"
                  checked={query[key]}
                  onChange={(event) =>
                    update(
                      key === 'openNow'
                        ? { openNow: event.target.checked }
                        : { allBranchPlans: event.target.checked }
                    )
                  }
                  className={`${checkboxClassName} mt-1`}
                />
                <span>
                  <span className="block text-[15px] text-white/85">{label}</span>
                  <span className="block text-sm text-white/50">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </Section>
      </div>

      <div className="flex gap-3 border-t border-white/10 px-6 py-4">
        <button
          type="button"
          onClick={onClearAll}
          className={buttonClassName({ variant: 'outline', size: 'md', className: 'flex-1' })}
        >
          {t.filters.clearAll}
        </button>
        <button
          type="button"
          onClick={onClose}
          className={buttonClassName({ variant: 'primary', size: 'md', className: 'flex-1' })}
        >
          {t.filters.showResults}
        </button>
      </div>
    </dialog>
  );
}
