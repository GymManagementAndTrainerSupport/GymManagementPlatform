import { cacheLife, cacheTag } from 'next/cache';
import { apiClient } from '@/shared/lib/api-client';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { isValidSubdomain } from '../lib/host';
import type { GymSite, SiteTemplateId } from '../types';

// Public gym website API (server only).
//
// TODO(api): the backend has none of this yet. The site expects:
//   GET  /public/sites/{subdomain}            -> GymSite, or 404 when the subdomain is unknown or the
//                                               gym is inactive, suspended or unpublished
//   POST /public/sites/{subdomain}/inquiries  <- JoinInquiry (FR-GYM-09), 201 on success
// and, for the Manager Portal later (authenticated):
//   PATCH /manager/website { template }       (template choice, FR-GYM-05/06)
// GymSite must contain published information only (see types.ts). After a manager publishes a
// change, the backend should call POST /api/gym-sites/revalidate so the cached copy is refreshed.

export type JoinInquiry = {
  fullName: string;
  phone: string;
  email: string | null;
  branchId: string | null;
  message: string | null;
};

/** Cache tag of one gym's website data. Cache entries are keyed by subdomain, never shared. */
export const siteCacheTag = (subdomain: string) => `gym-site:${subdomain}`;

export async function getGymSite(subdomain: string): Promise<GymSite | null> {
  'use cache';
  cacheTag(siteCacheTag(subdomain));
  cacheLife('minutes');
  if (!isValidSubdomain(subdomain)) return null;

  let site: GymSite | null;
  if (isMockDataEnabled()) {
    site = await (await import('./mock/mock-gym-sites')).mockGetGymSite(subdomain);
  } else {
    try {
      site = await apiClient.get<GymSite>(`/public/sites/${encodeURIComponent(subdomain)}`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('API 404')) return null;
      throw error; // Not cached: the next request tries again.
    }
  }
  // Never show a site for a different gym than the one the host asked for.
  return site && site.gym.subdomain === subdomain ? site : null;
}

export async function sendJoinInquiry(subdomain: string, inquiry: JoinInquiry): Promise<void> {
  if (isMockDataEnabled()) {
    await (await import('./mock/mock-gym-sites')).mockSubmitInquiry(subdomain, inquiry);
    return;
  }
  await apiClient.post(`/public/sites/${encodeURIComponent(subdomain)}/inquiries`, inquiry);
}

/** Development only: the Manager Portal will save the template through its own endpoint. */
export async function saveSiteTemplate(subdomain: string, template: SiteTemplateId): Promise<void> {
  if (!isMockDataEnabled()) throw new Error('Template selection needs the Manager Portal API.');
  await (await import('./mock/mock-gym-sites')).mockSaveTemplate(subdomain, template);
}
