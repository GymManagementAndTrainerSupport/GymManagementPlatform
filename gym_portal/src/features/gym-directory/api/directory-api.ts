import { apiClient } from '@/shared/lib/api-client';
import { toRequestParams } from '../lib/query';
import type { Coordinates, DirectoryFilterOptions, DirectoryPage, DirectoryQuery } from '../types';

// Public Directory API. Runs on the server (first render) and in the browser (later searches).
//
// TODO(api): the backend has no Directory module yet. The page expects:
//   GET /public/directory/filters -> DirectoryFilterOptions
//   GET /public/directory/gyms    -> DirectoryPage
// with these query parameters (all optional):
//   q            text matched against gym name, service names and equipment names
//   city, area   ids from /filters (`city` may also be a city name, as typed on the landing page)
//   lat, lng     visitor position; enables `distanceKm`, `radius` and `sort=distance`
//   radius       km from lat/lng; branches without a published position never match
//   equipment, muscles, services   comma-separated ids; a branch must have all of them
//   period       month | year (default month), with min / max in the directory currency
//   allBranches=1  only plans valid at every branch
//   openNow=1    only branches open now, evaluated with each branch's hours and time zone
//   sort         name | price | distance (default name)
//   page, pageSize (max 50)
// Rules: only active gyms; branch filters apply per branch (a gym matches when one of its
// branches does); plans and prices only for the matched branches.
//
// `mock` comes from the server's isMockDataEnabled(): the browser cannot read that setting.
// Mock code is loaded lazily, so production bundles never fetch it.

type Options = { mock: boolean; signal?: AbortSignal };

export async function fetchFilterOptions({
  mock,
  signal,
}: Options): Promise<DirectoryFilterOptions> {
  if (mock) return (await import('./mock/mock-directory')).mockFetchFilterOptions();
  return apiClient.get<DirectoryFilterOptions>('/public/directory/filters', { signal });
}

export async function searchDirectory(
  query: DirectoryQuery,
  location: Coordinates | null,
  { mock, signal }: Options
): Promise<DirectoryPage> {
  const params = toRequestParams(query, location);
  const page = mock
    ? await (await import('./mock/mock-directory')).mockSearchDirectory(params)
    : await apiClient.get<DirectoryPage>(`/public/directory/gyms?${params}`, { signal });
  signal?.throwIfAborted();
  // Public listings must never show inactive gyms, whatever the source returns.
  return { ...page, items: page.items.filter((item) => item.gym.isActive) };
}
