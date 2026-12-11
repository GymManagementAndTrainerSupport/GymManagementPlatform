'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { CloseIcon, CompassIcon, SearchIcon } from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import { fetchFilterOptions } from '../api/directory-api';
import { useDebouncedCallback } from '../hooks/use-debounced-callback';
import { useDirectoryQuery } from '../hooks/use-directory-query';
import { useDirectoryResults } from '../hooks/use-directory-results';
import { useGeolocation } from '../hooks/use-geolocation';
import { fill } from '../lib/format';
import { clearFilters, countActiveFilters } from '../lib/query';
import type {
  DirectoryFilterOptions,
  DirectoryQuery,
  DirectoryResult,
  DirectoryState,
} from '../types';
import { DirectoryHero } from './directory-hero';
import {
  ActiveFilterChips,
  DirectoryEmptyState,
  DirectoryErrorState,
  LocationNotice,
  Pagination,
  SortSelect,
  resultSummary,
} from './directory-parts';
import { FilterDrawer } from './filter-drawer';
import { CompareBar, CompareDialog, MAX_COMPARE } from './gym-comparison';
import { GymCard, GymCardSkeleton, type GymsDictionary, type OptionLabels } from './gym-card';
import type { MapPoint } from './gym-map';

// Leaflet needs the browser, so the map is only ever rendered on the client.
const GymMap = dynamic(() => import('./gym-map').then((m) => m.GymMap), { ssr: false });

const fieldClassName =
  'h-[52px] w-full border border-white/20 bg-black/70 text-[15px] text-white placeholder:text-white/45 focus-visible:border-brand-400 focus-visible:outline-none';
const toggleClassName =
  'focus-visible:outline-brand-400 flex h-10 shrink-0 items-center gap-2 border px-3.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50';

/** Name and city search in the page header. Typing searches after a short pause. */
function SearchForm({
  query,
  update,
  options,
  onSubmitted,
  t,
}: {
  query: DirectoryQuery;
  update: (patch: Partial<DirectoryQuery>) => void;
  options: DirectoryFilterOptions | null;
  onSubmitted: () => void;
  t: GymsDictionary;
}) {
  const [draft, setDraft] = useState(query.q);
  const [synced, setSynced] = useState(query.q);
  if (synced !== query.q) {
    setSynced(query.q);
    setDraft(query.q);
  }
  const search = useDebouncedCallback((q: string) => update({ q }), 400);
  const cityValue =
    options?.cities.find((c) => c.id === query.city || c.name === query.city)?.id ?? '';

  return (
    <form
      role="search"
      aria-label={t.search.label}
      onSubmit={(event) => {
        event.preventDefault();
        search.flush();
        onSubmitted();
      }}
      className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem] lg:grid-cols-[minmax(0,1fr)_15rem_auto] lg:gap-0"
    >
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold tracking-[0.14em] text-white/60 uppercase lg:sr-only">
          {t.search.name}
        </span>
        <span className="relative block">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-white/50" />
          <input
            type="search"
            name="q"
            value={draft}
            maxLength={100}
            autoComplete="off"
            placeholder={t.search.namePlaceholder}
            onChange={(event) => {
              setDraft(event.target.value);
              search.run(event.target.value);
            }}
            className={`${fieldClassName} pr-12 pl-12 [&::-webkit-search-cancel-button]:hidden`}
          />
          {draft && (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                search.run('');
                search.flush();
              }}
              aria-label={t.search.clear}
              className="focus-visible:outline-brand-400 absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center text-white/60 hover:text-white focus-visible:outline-2"
            >
              <CloseIcon className="size-4" />
            </button>
          )}
        </span>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold tracking-[0.14em] text-white/60 uppercase lg:sr-only">
          {t.search.city}
        </span>
        <select
          name="city"
          value={cityValue}
          onChange={(event) => update({ city: event.target.value || null, area: null })}
          disabled={!options}
          className={`${fieldClassName} px-4 lg:border-l-0`}
        >
          <option value="">{t.search.anyCity}</option>
          {options?.cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className={buttonClassName({
          variant: 'primary',
          size: 'lg',
          className: 'sm:col-span-2 lg:col-span-1 lg:self-end',
        })}
      >
        <SearchIcon className="size-4" />
        {t.search.submit}
      </button>
    </form>
  );
}

export function GymDirectory({
  locale,
  t,
  mock,
  initialOptions,
  initialState,
  initialKey,
}: {
  locale: Locale;
  t: GymsDictionary;
  /** Whether development sample data is on (decided on the server). */
  mock: boolean;
  initialOptions: DirectoryFilterOptions | null;
  initialState: DirectoryState;
  initialKey: string;
}) {
  const { query, update } = useDirectoryQuery();
  const geo = useGeolocation();
  const location = geo.coords;
  const { state, loading, retry } = useDirectoryResults({
    query,
    location,
    initial: initialState,
    initialKey,
    mock,
  });
  const [options, setOptions] = useState(initialOptions);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compared, setCompared] = useState<DirectoryResult[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const resultsRef = useRef<HTMLDivElement>(null);
  const wantsDistance = useRef(false);

  const activeFilters = countActiveFilters(query);
  const labels: OptionLabels = useMemo(
    () => ({
      equipment: new Map(options?.equipment.map((item) => [item.id, item.name])),
      services: new Map(options?.services.map((item) => [item.id, item.name])),
    }),
    [options]
  );

  // After "Near me" succeeds, sort by distance.
  useEffect(() => {
    if (geo.status === 'granted' && wantsDistance.current) {
      wantsDistance.current = false;
      if (query.sort !== 'distance') update({ sort: 'distance' });
    }
  }, [geo.status, query.sort, update]);

  const requestLocation = useCallback(() => {
    wantsDistance.current = true;
    geo.request();
  }, [geo]);

  const retryOptions = () => {
    fetchFilterOptions({ mock })
      .then(setOptions)
      .catch(() => setOptions(null));
  };

  const scrollToResults = () =>
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const clearAll = () => update(clearFilters(query));

  const data = state.status === 'ready' ? state.data : null;
  const items = useMemo(() => data?.items ?? [], [data]);
  const pageCount = data ? Math.ceil(data.total / data.pageSize) : 0;
  const offset = data ? (data.page - 1) * data.pageSize : 0;

  const points: MapPoint[] = useMemo(
    () =>
      items.flatMap((result, index) =>
        result.branches
          .filter((branch) => branch.coordinates)
          .map((branch) => ({
            gymId: result.gym.id,
            gymName: result.gym.name,
            branchName: branch.name,
            multiBranch: result.gym.branchCount > 1,
            number: offset + index + 1,
            href: localizedPath(locale, publicRoutes.gymDetails(result.gym.slug)),
            coordinates: branch.coordinates!,
          }))
      ),
    [items, offset, locale]
  );
  const missingCount = items.filter(
    (result) => !result.branches.some((branch) => branch.coordinates)
  ).length;

  const city = options?.cities.find((c) => c.id === query.city || c.name === query.city);
  const area = city?.areas.find((a) => a.id === query.area);
  const summary = resultSummary({
    total: data?.total ?? 0,
    place: city ? [area?.name, city.name].filter(Boolean).join(', ') : query.city,
    nearYou: Boolean(location),
    filters: activeFilters,
    t,
    locale,
  });

  const toggleCompare = (result: DirectoryResult, checked: boolean) =>
    setCompared((current) =>
      checked
        ? current.length < MAX_COMPARE && !current.some((r) => r.gym.id === result.gym.id)
          ? [...current, result]
          : current
        : current.filter((r) => r.gym.id !== result.gym.id)
    );
  // Prefer the current page's copy of a compared gym (fresh distance and plans for this search).
  const comparedNow = compared.map((r) => items.find((item) => item.gym.id === r.gym.id) ?? r);

  const selectFromMap = (gymId: string) => {
    setSelectedId(gymId);
    if (isDesktop)
      document
        .getElementById(`gym-${gymId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const showMap = isDesktop || view === 'map';
  const selectedResult = items.find((result) => result.gym.id === selectedId) ?? null;
  const needsLocation = !location && (query.sort === 'distance' || query.radiusKm !== null);

  const card = (result: DirectoryResult, index: number) => {
    const checked = compared.some((r) => r.gym.id === result.gym.id);
    return (
      <GymCard
        key={result.gym.id}
        result={result}
        markerNumber={
          result.branches.some((branch) => branch.coordinates) ? offset + index + 1 : null
        }
        locale={locale}
        t={t}
        labels={labels}
        period={query.period}
        highlighted={hoveredId === result.gym.id || selectedId === result.gym.id}
        onHighlight={setHoveredId}
        compare={{
          checked,
          disabled: !checked && compared.length >= MAX_COMPARE,
          onChange: (value) => toggleCompare(result, value),
        }}
        priority={index < 2}
      />
    );
  };

  return (
    <>
      <DirectoryHero t={t}>
        <SearchForm
          query={query}
          update={update}
          options={options}
          onSubmitted={scrollToResults}
          t={t}
        />
      </DirectoryHero>

      <section aria-labelledby="gym-results-title" className="relative bg-black">
        {/* Filter and sort bar, kept under the sticky navbar. */}
        <div className="sticky top-16 z-30 border-y border-white/10 bg-[#0b0b0b]/95 backdrop-blur lg:top-20">
          <div
            role="toolbar"
            aria-label={t.toolbar.label}
            className="mx-auto flex h-16 max-w-[96rem] [scrollbar-width:none] items-center gap-2 overflow-x-auto px-5 sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-haspopup="dialog"
              className={`${toggleClassName} border-white/25 font-bold text-white hover:border-white/50`}
            >
              {t.toolbar.filters}
              {activeFilters > 0 && (
                <span className="bg-brand-400 font-heading grid h-5 min-w-5 place-items-center px-1 text-xs text-black">
                  {activeFilters}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-pressed={geo.status === 'granted'}
              disabled={geo.status === 'locating'}
              onClick={() => (geo.status === 'granted' ? geo.stop() : requestLocation())}
              className={`${toggleClassName} ${geo.status === 'granted' ? 'border-brand-400 bg-brand-400 text-black' : 'border-white/15 text-white/80 hover:border-white/40'}`}
            >
              <CompassIcon className="size-4" />
              {geo.status === 'locating' ? t.toolbar.locating : t.toolbar.nearMe}
            </button>
            {(
              [
                ['openNow', t.toolbar.openNow],
                ['allBranchPlans', t.toolbar.allBranchPlans],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={query[key]}
                onClick={() =>
                  update(
                    key === 'openNow'
                      ? { openNow: !query.openNow }
                      : { allBranchPlans: !query.allBranchPlans }
                  )
                }
                className={`${toggleClassName} ${query[key] ? 'border-brand-400 bg-brand-400 text-black' : 'border-white/15 text-white/80 hover:border-white/40'}`}
              >
                {label}
              </button>
            ))}
            <div className="ml-auto hidden shrink-0 sm:block">
              <SortSelect
                value={query.sort}
                hasLocation={Boolean(location)}
                onChange={(sort) => update({ sort })}
                t={t}
              />
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[96rem] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div
            ref={resultsRef}
            className="scroll-mt-36 px-5 py-8 sm:px-6 lg:scroll-mt-40 lg:px-8 lg:py-10"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="gym-results-title"
                  className="font-heading text-3xl font-medium tracking-[0.02em] text-white uppercase"
                >
                  <span className="sr-only">{t.results.title}: </span>
                  {data ? summary.count : t.results.title}
                </h2>
                <p className="mt-1 text-sm text-white/55" aria-live="polite">
                  {[summary.where, summary.filters].filter(Boolean).join(' · ')}
                  {loading && <span className="text-brand-300"> · {t.results.updating}</span>}
                </p>
              </div>
              {/* List or map on phones and tablets; both side by side from lg. */}
              <div
                role="group"
                aria-label={t.view.label}
                className="grid grid-cols-2 border border-white/15 p-1 lg:hidden"
              >
                {(['list', 'map'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={view === value}
                    onClick={() => setView(value)}
                    className={`focus-visible:outline-brand-400 h-9 px-4 text-xs font-bold tracking-[0.12em] uppercase focus-visible:outline-2 ${view === value ? 'bg-brand-400 text-black' : 'text-white/70'}`}
                  >
                    {value === 'list' ? t.view.list : t.view.map}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 sm:hidden">
              <SortSelect
                value={query.sort}
                hasLocation={Boolean(location)}
                onChange={(sort) => update({ sort })}
                t={t}
              />
            </div>

            <div className="mt-5 space-y-4 empty:hidden">
              <ActiveFilterChips
                query={query}
                options={options}
                update={update}
                onClearAll={clearAll}
                locale={locale}
                t={t}
              />
              <LocationNotice
                status={geo.status}
                needed={needsLocation}
                onRequest={requestLocation}
                onStop={geo.stop}
                t={t}
              />
            </div>

            <div className={`mt-6 ${!isDesktop && view === 'map' ? 'hidden' : ''}`}>
              {state.status === 'error' && !loading ? (
                <DirectoryErrorState onRetry={retry} t={t} />
              ) : loading && items.length === 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {[0, 1, 2, 3].map((index) => (
                    <GymCardSkeleton key={index} />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <DirectoryEmptyState
                  onClear={
                    activeFilters > 0 || query.q
                      ? () => update({ ...clearFilters(query), q: '' })
                      : null
                  }
                  t={t}
                />
              ) : (
                <>
                  <ul
                    aria-busy={loading}
                    className={`grid gap-5 motion-safe:transition-opacity sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 ${loading ? 'opacity-50' : ''}`}
                  >
                    {items.map((result, index) => (
                      <li key={result.gym.id} className="flex">
                        <div className="flex w-full">{card(result, index)}</div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-white/50">
                      {fill(t.results.range, {
                        from: offset + 1,
                        to: offset + items.length,
                        total: data!.total,
                      })}
                    </p>
                    <Pagination
                      page={data!.page}
                      pageCount={pageCount}
                      onChange={(page) => {
                        update({ page });
                        scrollToResults();
                      }}
                      t={t}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {showMap && (
            <div className="px-5 pb-8 sm:px-6 lg:sticky lg:top-36 lg:h-[calc(100svh-9rem)] lg:p-0">
              <GymMap
                points={points}
                missingCount={missingCount}
                showNoLocations={!loading && items.length > 0 && points.length === 0}
                userLocation={location}
                highlightedId={hoveredId ?? selectedId}
                onSelect={selectFromMap}
                t={t}
                className="h-[65svh] lg:h-full lg:border-y-0 lg:border-r-0"
              />
              {!isDesktop && selectedResult && (
                <div className="mt-4">{card(selectedResult, items.indexOf(selectedResult))}</div>
              )}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 z-40">
          <CompareBar
            selected={comparedNow}
            onRemove={(gymId) =>
              setCompared((current) => current.filter((r) => r.gym.id !== gymId))
            }
            onClear={() => setCompared([])}
            onOpen={() => setCompareOpen(true)}
            t={t}
          />
        </div>
      </section>

      <FilterDrawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        query={query}
        update={update}
        options={options}
        onRetryOptions={retryOptions}
        location={geo.status}
        onRequestLocation={requestLocation}
        onClearAll={clearAll}
        t={t}
      />
      <CompareDialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        selected={comparedNow}
        labels={labels}
        period={query.period}
        hasLocation={Boolean(location)}
        locale={locale}
        t={t}
      />
    </>
  );
}
