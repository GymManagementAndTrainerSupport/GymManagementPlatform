import { connection } from 'next/server';
import type { Locale } from '@/shared/i18n/config';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { Container } from '@/shared/ui/container';
import { fetchFilterOptions, searchDirectory } from '../api/directory-api';
import { parseQuery, toRequestParams } from '../lib/query';
import type { DirectoryState } from '../types';
import { DirectoryHero } from './directory-hero';
import { GymCardSkeleton, type GymsDictionary } from './gym-card';
import { GymDirectory } from './gym-directory';

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Server part of the directory: renders the first results for the URL (so they are in the HTML)
 * and hands over to the client, which runs later searches. The visitor's location is never sent
 * from here; distance search only happens in the browser.
 */
export async function GymDirectoryLoader({
  locale,
  t,
  searchParams,
}: {
  locale: Locale;
  t: GymsDictionary;
  searchParams: Promise<SearchParams>;
}) {
  // Results depend on the moment of the request ("open now" is evaluated against the current
  // time), so they are always rendered per request, never prerendered.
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
    fetchFilterOptions({ mock }).catch((error: unknown) => {
      console.error('Gym directory filter options failed', error);
      return null;
    }),
    searchDirectory(query, null, { mock }).then(
      (data): DirectoryState => ({ status: 'ready', data }),
      (error: unknown): DirectoryState => {
        console.error('Gym directory search failed', error);
        return { status: 'error' };
      }
    ),
  ]);

  return (
    <GymDirectory
      locale={locale}
      t={t}
      mock={mock}
      initialOptions={options}
      initialState={initialState}
      initialKey={toRequestParams(query, null).toString()}
    />
  );
}

/** Shown while the first results load: same header, placeholder controls and skeleton cards. */
export function GymDirectoryFallback({ t }: { t: GymsDictionary }) {
  return (
    <div aria-busy="true">
      <DirectoryHero t={t}>
        <div
          aria-hidden="true"
          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem] lg:grid-cols-[minmax(0,1fr)_15rem_9rem] lg:gap-0"
        >
          <div className="h-[52px] border border-white/20 bg-black/70" />
          <div className="h-[52px] border border-white/20 bg-black/70 lg:border-l-0" />
          <div className="bg-brand-400/60 h-[52px] sm:col-span-2 lg:col-span-1" />
        </div>
      </DirectoryHero>
      <div className="h-16 border-y border-white/10 bg-[#0b0b0b]" />
      <Container className="py-10">
        <div className="h-9 w-40 bg-white/10 motion-safe:animate-pulse" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <GymCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </div>
  );
}
