'use client';

import type { Locale } from '@/shared/i18n/config';
import { buttonClassName } from '@/shared/ui/button';
import { CloseIcon, CompassIcon, MapPinIcon, SearchIcon } from '@/shared/ui/icons';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import type { GeolocationStatus } from '../hooks/use-geolocation';
import { fill, plural } from '../lib/format';
import type { DirectoryFilterOptions, DirectoryQuery, DirectorySort } from '../types';
import type { GymsDictionary } from './gym-card';

type Chip = { key: string; label: string; remove: Partial<DirectoryQuery> };

/** Removable tags for every active filter. Removing one keeps the search text and the rest. */
export function ActiveFilterChips({
  query,
  options,
  update,
  onClearAll,
  locale,
  t,
}: {
  query: DirectoryQuery;
  options: DirectoryFilterOptions | null;
  update: (patch: Partial<DirectoryQuery>) => void;
  onClearAll: () => void;
  locale: Locale;
  t: GymsDictionary;
}) {
  const name = (list: { id: string; name: string }[] | undefined, id: string) =>
    list?.find((option) => option.id === id)?.name ?? id;
  const city = options?.cities.find(
    (entry) => entry.id === query.city || entry.name === query.city
  );
  const currency = options?.currency;
  const price = (amount: number) =>
    currency ? formatPrice(amount, currency, locale) : formatCount(amount, locale);
  const period = t.periods[query.period];

  const chips: Chip[] = [];
  if (query.city)
    chips.push({
      key: 'city',
      label: city?.name ?? query.city,
      remove: { city: null, area: null },
    });
  if (query.area)
    chips.push({ key: 'area', label: name(city?.areas, query.area), remove: { area: null } });
  if (query.radiusKm !== null)
    chips.push({
      key: 'radius',
      label: fill(t.chips.withinKm, { km: query.radiusKm }),
      remove: { radiusKm: null },
    });
  for (const id of query.equipment)
    chips.push({
      key: `eq-${id}`,
      label: name(options?.equipment, id),
      remove: { equipment: query.equipment.filter((e) => e !== id) },
    });
  for (const id of query.muscleGroups)
    chips.push({
      key: `mg-${id}`,
      label: name(options?.muscleGroups, id),
      remove: { muscleGroups: query.muscleGroups.filter((m) => m !== id) },
    });
  for (const id of query.services)
    chips.push({
      key: `sv-${id}`,
      label: name(options?.services, id),
      remove: { services: query.services.filter((s) => s !== id) },
    });
  if (query.minPrice !== null || query.maxPrice !== null) {
    const label =
      query.minPrice !== null && query.maxPrice !== null
        ? fill(t.chips.priceRange, {
            min: price(query.minPrice),
            max: price(query.maxPrice),
            period,
          })
        : query.minPrice !== null
          ? fill(t.chips.priceFrom, { min: price(query.minPrice), period })
          : fill(t.chips.priceUpTo, { max: price(query.maxPrice!), period });
    chips.push({ key: 'price', label, remove: { minPrice: null, maxPrice: null } });
  }
  if (query.openNow)
    chips.push({ key: 'open', label: t.filters.openNow, remove: { openNow: false } });
  if (query.allBranchPlans)
    chips.push({
      key: 'plans',
      label: t.filters.allBranchPlans,
      remove: { allBranchPlans: false },
    });

  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="sr-only">{t.chips.label}</p>
      <ul className="contents">
        {chips.map((chip) => (
          <li key={chip.key}>
            <button
              type="button"
              onClick={() => update(chip.remove)}
              aria-label={fill(t.chips.remove, { name: chip.label })}
              className="group hover:border-brand-400 focus-visible:outline-brand-400 flex h-9 items-center gap-2 border border-white/20 bg-white/5 pr-2 pl-3 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {chip.label}
              <CloseIcon className="group-hover:text-brand-400 size-4 text-white/50" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClearAll}
        className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 h-9 px-2 text-xs font-bold tracking-[0.12em] uppercase focus-visible:outline-2"
      >
        {t.chips.clearAll}
      </button>
    </div>
  );
}

export function SortSelect({
  value,
  hasLocation,
  onChange,
  t,
}: {
  value: DirectorySort;
  hasLocation: boolean;
  onChange: (sort: DirectorySort) => void;
  t: GymsDictionary;
}) {
  return (
    <label className="flex items-center gap-3 text-sm text-white/60">
      <span className="shrink-0">{t.sort.label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as DirectorySort)}
        className="focus-visible:border-brand-400 h-10 border border-white/15 bg-black px-3 text-sm text-white focus-visible:outline-none"
      >
        <option value="distance">{hasLocation ? t.sort.distance : t.sort.distanceOff}</option>
        <option value="price">{t.sort.price}</option>
        <option value="name">{t.sort.name}</option>
      </select>
    </label>
  );
}

/** Explains location-based discovery, and what to do when the browser can't provide it. */
export function LocationNotice({
  status,
  needed,
  onRequest,
  onStop,
  t,
}: {
  status: GeolocationStatus;
  /** The visitor asked for distance sorting or a radius while no location is known. */
  needed: boolean;
  onRequest: () => void;
  onStop: () => void;
  t: GymsDictionary;
}) {
  if (status === 'granted') {
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/70">
        <MapPinIcon className="text-brand-400 size-4" />
        {t.location.using}
        <button
          type="button"
          onClick={onStop}
          className="text-white/55 underline underline-offset-4 hover:text-white"
        >
          {t.location.stop}
        </button>
      </p>
    );
  }
  const blocked = status === 'denied' || status === 'unavailable';
  if (!blocked && !needed) return null;
  const message =
    status === 'denied'
      ? t.location.denied
      : status === 'unavailable'
        ? t.location.unavailable
        : `${t.location.needed} ${t.location.why}`;
  return (
    <div
      role={blocked ? 'alert' : 'status'}
      className="border-l-brand-400 flex flex-col gap-3 border border-l-4 border-white/10 bg-[#141414] px-4 py-3 text-sm text-white/75 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="flex gap-3">
        <CompassIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
        {message}
      </p>
      <button
        type="button"
        onClick={onRequest}
        disabled={status === 'locating'}
        className={buttonClassName({ variant: 'brandOutline', size: 'sm' })}
      >
        {blocked ? t.location.retry : t.location.share}
      </button>
    </div>
  );
}

export function DirectoryEmptyState({
  onClear,
  t,
}: {
  onClear: (() => void) | null;
  t: GymsDictionary;
}) {
  return (
    <div className="border-l-brand-400 flex flex-col items-start gap-5 border border-l-4 border-white/10 bg-[#141414] px-6 py-10 sm:px-8">
      <span className="bg-brand-400 grid size-12 place-items-center text-black">
        <SearchIcon className="size-6" />
      </span>
      <div>
        <h3 className="font-heading text-2xl font-medium tracking-[0.03em] text-white uppercase">
          {t.empty.title}
        </h3>
        <p className="mt-1.5 text-sm text-white/60">{t.empty.description}</p>
      </div>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className={buttonClassName({ variant: 'brandOutline', size: 'md' })}
        >
          {t.empty.clear}
        </button>
      )}
    </div>
  );
}

export function DirectoryErrorState({ onRetry, t }: { onRetry: () => void; t: GymsDictionary }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-5 border border-l-4 border-white/10 border-l-red-400 bg-[#141414] px-6 py-10 sm:px-8"
    >
      <div>
        <h3 className="font-heading text-2xl font-medium tracking-[0.03em] text-white uppercase">
          {t.error.title}
        </h3>
        <p className="mt-1.5 text-sm text-white/60">{t.error.description}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className={buttonClassName({ variant: 'outline', size: 'md' })}
      >
        {t.error.retry}
      </button>
    </div>
  );
}

/** Page links. Changing page keeps every filter and the sorting (they live in the URL). */
export function Pagination({
  page,
  pageCount,
  onChange,
  t,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  t: GymsDictionary;
}) {
  if (pageCount <= 1) return null;
  // First, last, and the pages around the current one.
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((p) => p >= 1 && p <= pageCount)
    .sort((a, b) => a - b);
  const button =
    'focus-visible:outline-brand-400 grid h-11 min-w-11 place-items-center border px-3 text-sm focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-35';

  return (
    <nav aria-label={t.pagination.label} className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={`${button} border-white/15 text-white/80 hover:border-white/40`}
      >
        {t.pagination.previous}
      </button>
      {pages.map((p, index) => (
        <span key={p} className="contents">
          {index > 0 && p - pages[index - 1] > 1 && (
            <span aria-hidden="true" className="px-1 text-white/35">
              …
            </span>
          )}
          <button
            type="button"
            onClick={() => onChange(p)}
            aria-label={fill(t.pagination.page, { page: p })}
            aria-current={p === page ? 'page' : undefined}
            className={`${button} font-heading ${p === page ? 'border-brand-400 bg-brand-400 text-black' : 'border-white/15 text-white/80 hover:border-white/40'}`}
          >
            {p}
          </button>
        </span>
      ))}
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        className={`${button} border-white/15 text-white/80 hover:border-white/40`}
      >
        {t.pagination.next}
      </button>
    </nav>
  );
}

export function resultSummary({
  total,
  place,
  nearYou,
  filters,
  t,
  locale,
}: {
  total: number;
  place: string | null;
  nearYou: boolean;
  filters: number;
  t: GymsDictionary;
  locale: Locale;
}) {
  const count = plural(total, t.results.countOne, t.results.countMany).replace(
    String(total),
    formatCount(total, locale)
  );
  const where = place ? fill(t.results.inPlace, { place }) : nearYou ? t.results.nearYou : null;
  return {
    count,
    where,
    filters: filters > 0 ? plural(filters, t.results.filtersOne, t.results.filtersMany) : null,
  };
}
