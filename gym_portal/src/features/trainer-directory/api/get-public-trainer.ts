import { cacheLife, cacheTag } from 'next/cache';
import { apiClient } from '@/shared/lib/api-client';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { PublicTrainer } from '../types';

// Public trainer profile (server only): GET /public/trainers/{slug}, see trainer-directory-api.ts.
/** Cache tag of one trainer's public profile (refresh it when the trainer or manager changes it). */
export const trainerCacheTag = (slug: string) => `trainer:${slug}`;

/** One published trainer profile (server only), or null when it is not public. Cached per trainer. */
export async function getPublicTrainer(slug: string): Promise<PublicTrainer | null> {
  'use cache';
  cacheTag(trainerCacheTag(slug));
  cacheLife('minutes');
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;

  let trainer: PublicTrainer | null;
  if (isMockDataEnabled()) {
    trainer = await (await import('./mock/mock-trainers')).mockGetTrainer(slug);
  } else {
    try {
      trainer = await apiClient.get<PublicTrainer>(`/public/trainers/${encodeURIComponent(slug)}`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('API 404')) return null;
      throw error; // Not cached: the next request tries again.
    }
  }
  // Same rules as the directory: the requested profile only, and only with an active gym.
  return trainer && trainer.slug === slug && trainer.affiliations.length > 0 ? trainer : null;
}
