import { apiClient } from '@/shared/lib/api-client';
import { toRequestParams } from '../lib/query';
import type { TrainerFilterOptions, TrainerPage, TrainerQuery } from '../types';

// Public trainer directory API. Runs on the server (first render) and in the browser (later
// searches).
//
// TODO(api): the backend has no trainer directory yet. The page is built against:
//   GET /public/trainers/filters -> TrainerFilterOptions
//   GET /public/trainers         -> TrainerPage
// Query parameters (all optional):
//   q          partial, case-insensitive match on the trainer's public name
//   specialty  one specialty id from /filters
//   city       one city id from /filters; matches trainers with a branch in that city
//   gym        one gym slug from /filters; matches trainers working at that gym
//   page, pageSize (max 48)
// Rules (FR-DIR-08, FR-TRN-14): only published profiles, only active gyms and their active
// branches; public profile fields only (types.ts). Results sorted by name.
//   GET /public/trainers/{slug} -> PublicTrainer, or 404 when the profile is unknown, hidden, or
//                                  has no active gym (public profile page, /trainers/{slug})
//
// `mock` comes from the server's isMockDataEnabled(); mock code is loaded lazily, so production
// bundles never fetch it.

type Options = { mock: boolean; signal?: AbortSignal };

export async function fetchTrainerFilters({
  mock,
  signal,
}: Options): Promise<TrainerFilterOptions> {
  if (mock) return (await import('./mock/mock-trainers')).mockFetchTrainerFilters();
  return apiClient.get<TrainerFilterOptions>('/public/trainers/filters', { signal });
}

export async function searchTrainers(
  query: TrainerQuery,
  { mock, signal }: Options
): Promise<TrainerPage> {
  const params = toRequestParams(query);
  const page = mock
    ? await (await import('./mock/mock-trainers')).mockSearchTrainers(params)
    : await apiClient.get<TrainerPage>(`/public/trainers?${params}`, { signal });
  signal?.throwIfAborted();
  // A profile without an active gym must not be shown, whatever the source returns.
  return { ...page, items: page.items.filter((trainer) => trainer.affiliations.length > 0) };
}
