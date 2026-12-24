'use client';

import { useRef, useState } from 'react';
import { useDebouncedCallback } from '@/features/gym-directory/hooks/use-debounced-callback';
import type { Locale } from '@/shared/i18n/config';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { CloseIcon, SearchIcon } from '@/shared/ui/icons';
import { formatCount } from '@/shared/utils/format-price';
import { fetchTrainerFilters } from '../api/trainer-directory-api';
import { useTrainerQuery } from '../hooks/use-trainer-query';
import { useTrainerResults } from '../hooks/use-trainer-results';
import { clearFilters, countActiveFilters } from '../lib/query';
import type { Option, TrainerFilterOptions, TrainerQuery, TrainerResultsState } from '../types';
import { GymCombobox } from './gym-combobox';
import { TrainerCard, TrainerCardSkeleton, type TrainersDictionary } from './trainer-card';
import {
  TrainersEmptyState,
  TrainersErrorState,
  TrainersHero,
  TrainersPagination,
} from './trainer-directory-parts';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

const fieldClassName =
  'h-[52px] w-full border border-white/20 bg-black/70 text-[15px] text-white placeholder:text-white/45 focus-visible:border-brand-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-white/35';

/** Name search in the page header. Typing searches after a short pause; Search applies at once. */
function SearchForm({
  query,
  update,
  onSubmitted,
  t,
}: {
  query: TrainerQuery;
  update: (patch: Partial<TrainerQuery>) => void;
  onSubmitted: () => void;
  t: TrainersDictionary;
}) {
  const [draft, setDraft] = useState(query.q);
  const [synced, setSynced] = useState(query.q);
  if (synced !== query.q) {
    // The URL changed from elsewhere (chip, clear, Back): show its value.
    setSynced(query.q);
    setDraft(query.q);
  }
  const search = useDebouncedCallback((q: string) => update({ q }), 400);

  return (
    <form
      role="search"
      aria-label={t.search.label}
      onSubmit={(event) => {
        event.preventDefault();
        search.flush();
        onSubmitted();
      }}
      className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-0"
    >
      <label className="block">
        <span className="sr-only">{t.search.name}</span>
        <span className="relative block">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-white/50" />
          <input
            type="search"
            name="q"
            value={draft}
            maxLength={100}
            autoComplete="off"
            placeholder={t.search.placeholder}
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
      <button type="submit" className={buttonClassName({ variant: 'primary', size: 'lg' })}>
        <SearchIcon className="size-4" />
        {t.search.submit}
      </button>
    </form>
  );
}

/** One filter select; disabled (not hidden) when the backend sent no options for it. */
function FilterSelect({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: string | null;
  options: Option[];
  onChange: (value: string | null) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-bold tracking-[0.14em] text-white/55 uppercase">
        {label}
      </span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        disabled={options.length === 0}
        className={`${fieldClassName} h-12 bg-black px-3 ${value ? 'border-brand-400' : ''}`}
      >
        <option value="">{anyLabel}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
        {/* A shared link can name a value the options don't list (any more): keep it visible. */}
        {value && !options.some((option) => option.id === value) && (
          <option value={value}>{value}</option>
        )}
      </select>
    </label>
  );
}

export function TrainerDirectory({
  locale,
  t,
  mock,
  initialOptions,
  initialState,
  initialKey,
}: {
  locale: Locale;
  t: TrainersDictionary;
  /** Whether development sample data is on (decided on the server). */
  mock: boolean;
  initialOptions: TrainerFilterOptions | null;
  initialState: TrainerResultsState;
  initialKey: string;
}) {
  const { query, update } = useTrainerQuery();
  const { state, loading, retry } = useTrainerResults({
    query,
    initial: initialState,
    initialKey,
    mock,
  });
  const [options, setOptions] = useState(initialOptions);
  const resultsRef = useRef<HTMLDivElement>(null);

  const scrollToResults = () =>
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const retryOptions = () =>
    fetchTrainerFilters({ mock })
      .then(setOptions)
      .catch(() => setOptions(null));

  const data = state.status === 'ready' ? state.data : null;
  const items = data?.items ?? [];
  const offset = data ? (data.page - 1) * data.pageSize : 0;
  const pageCount = data ? Math.ceil(data.total / data.pageSize) : 0;
  const activeFilters = countActiveFilters(query);
  const nameOf = (list: Option[] | undefined, id: string) =>
    list?.find((o) => o.id === id)?.name ?? id;

  const chips = [
    query.specialty && {
      key: 'specialty',
      label: nameOf(options?.specialties, query.specialty),
      remove: { specialty: null },
    },
    query.city && {
      key: 'city',
      label: nameOf(options?.cities, query.city),
      remove: { city: null },
    },
    query.gym && { key: 'gym', label: nameOf(options?.gyms, query.gym), remove: { gym: null } },
  ].filter(Boolean) as { key: string; label: string; remove: Partial<TrainerQuery> }[];

  return (
    <>
      <TrainersHero t={t}>
        <SearchForm query={query} update={update} onSubmitted={scrollToResults} t={t} />
      </TrainersHero>

      <section aria-labelledby="trainer-results-title" className="bg-black pb-20">
        <div className="border-y border-white/10 bg-[#0b0b0b]">
          <Container className="py-5">
            <fieldset>
              <legend className="sr-only">{t.filters.label}</legend>
              <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-[1fr_1fr_1fr_auto]">
                <div className="col-span-2 sm:col-span-1">
                  <FilterSelect
                    label={t.filters.specialty}
                    anyLabel={t.filters.anySpecialty}
                    value={query.specialty}
                    options={options?.specialties ?? []}
                    onChange={(specialty) => update({ specialty })}
                  />
                </div>
                <FilterSelect
                  label={t.filters.city}
                  anyLabel={t.filters.anyCity}
                  value={query.city}
                  options={options?.cities ?? []}
                  onChange={(city) => update({ city })}
                />
                <GymCombobox
                  label={t.filters.gym}
                  placeholder={t.filters.gymPlaceholder}
                  noMatch={t.filters.noGymMatch}
                  clearLabel={t.filters.clearGym}
                  options={options?.gyms ?? []}
                  value={query.gym}
                  onChange={(gym) => update({ gym })}
                  inputClassName={`${fieldClassName} h-12 bg-black px-3`}
                />
                <button
                  type="button"
                  onClick={() => update(clearFilters(query, true))}
                  disabled={activeFilters === 0}
                  className={buttonClassName({
                    variant: 'ghost',
                    size: 'md',
                    className: `col-span-2 h-12 sm:col-span-3 lg:col-span-1 ${activeFilters === 0 ? 'max-lg:hidden' : ''}`,
                  })}
                >
                  {t.filters.clear}
                </button>
              </div>
            </fieldset>
            {!options && (
              <p
                role="alert"
                className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white/65"
              >
                {t.filters.unavailable}
                <button
                  type="button"
                  onClick={retryOptions}
                  className="text-brand-400 font-bold hover:underline"
                >
                  {t.filters.retry}
                </button>
              </p>
            )}
          </Container>
        </div>

        <Container>
          <div ref={resultsRef} className="scroll-mt-24 pt-10 lg:scroll-mt-28">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="trainer-results-title"
                  className="font-heading text-3xl font-medium tracking-[0.02em] text-white uppercase"
                >
                  <span className="sr-only">{t.results.title}: </span>
                  {data
                    ? data.total === 1
                      ? t.results.countOne
                      : fill(t.results.countMany, { count: formatCount(data.total, locale) })
                    : t.results.title}
                </h2>
                <p className="mt-1 min-h-5 text-sm text-white/55" aria-live="polite">
                  {activeFilters > 0 &&
                    (activeFilters === 1
                      ? t.results.filtersOne
                      : fill(t.results.filtersMany, { count: activeFilters }))}
                  {loading && <span className="text-brand-300"> · {t.results.updating}</span>}
                </p>
              </div>
              {chips.length > 0 && (
                <ul aria-label={t.chips.label} className="flex flex-wrap gap-2">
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
              )}
            </div>

            <div className="mt-8">
              {state.status === 'error' && !loading ? (
                <TrainersErrorState onRetry={retry} t={t} />
              ) : loading && items.length === 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((index) => (
                    <TrainerCardSkeleton key={index} />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <TrainersEmptyState
                  onClear={
                    activeFilters > 0 || query.q ? () => update(clearFilters(query, false)) : null
                  }
                  t={t}
                />
              ) : (
                <>
                  <ul
                    aria-busy={loading}
                    className={`grid gap-5 motion-safe:transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-50' : ''}`}
                  >
                    {items.map((trainer, index) => (
                      <li key={trainer.id}>
                        <TrainerCard trainer={trainer} locale={locale} t={t} priority={index < 3} />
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
                    <TrainersPagination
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
        </Container>
      </section>
    </>
  );
}
