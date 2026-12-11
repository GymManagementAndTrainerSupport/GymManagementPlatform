import { connection } from 'next/server';
import type { Locale } from '@/shared/i18n/config';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { Container } from '@/shared/ui/container';
import { fetchTrainerFilters, searchTrainers } from '../api/trainer-directory-api';
import { parseQuery, toRequestParams } from '../lib/query';
import type { TrainerResultsState } from '../types';
import { TrainerCardSkeleton, type TrainersDictionary } from './trainer-card';
import { TrainerDirectory } from './trainer-directory';
import { TrainersHero } from './trainer-directory-parts';

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Server part of the directory: renders the first results for the URL (so they are in the HTML,
 * and a shared link opens with its filters applied), then hands over to the client.
 */
export async function TrainerDirectoryLoader({
  locale,
  t,
  searchParams,
}: {
  locale: Locale;
  t: TrainersDictionary;
  searchParams: Promise<SearchParams>;
}) {
  // Rendered per request: results follow the URL and trainers' publication status.
  await connection();
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) params.set(key, first);
  }
  const query = parseQuery(params);
  const mock = isMockDataEnabled();

  const [options, initialState] = await Promise.all([
    fetchTrainerFilters({ mock }).catch((error: unknown) => {
      console.error('Trainer filter options failed', error);
      return null;
    }),
    searchTrainers(query, { mock }).then(
      (data): TrainerResultsState => ({ status: 'ready', data }),
      (error: unknown): TrainerResultsState => {
        console.error('Trainer search failed', error);
        return { status: 'error' };
      }
    ),
  ]);

  return (
    <TrainerDirectory
      locale={locale}
      t={t}
      mock={mock}
      initialOptions={options}
      initialState={initialState}
      initialKey={toRequestParams(query).toString()}
    />
  );
}

/** Shown while the first results load: same header, placeholder controls and skeleton cards. */
export function TrainerDirectoryFallback({ t }: { t: TrainersDictionary }) {
  return (
    <div aria-busy="true">
      <TrainersHero t={t}>
        <div aria-hidden="true" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem] sm:gap-0">
          <div className="h-[52px] border border-white/20 bg-black/70" />
          <div className="bg-brand-400/60 h-[52px]" />
        </div>
      </TrainersHero>
      <div className="h-[118px] border-y border-white/10 bg-[#0b0b0b]" />
      <Container className="py-10">
        <div className="h-9 w-48 bg-white/10 motion-safe:animate-pulse" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <TrainerCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </div>
  );
}
