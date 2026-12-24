import { cacheLife, cacheTag } from 'next/cache';
import { apiClient } from '@/shared/lib/api-client';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { PlatformPackage } from '../types';

// Platform packages API (server only).
//
// TODO(api): the backend has no package endpoint yet. The pricing page is built against:
//   GET /public/platform-packages -> PlatformPackage[]
//     Active packages only (FR-PKG-02), in the order the Admin configured them, with the fields in
//     types.ts: price, currency, billing period, branch/member/trainer limits (null = unlimited),
//     AI capabilities and monthly AI request limit (FR-PKG-11), featured flag, other features.
//   Optional: ?branches=N to return only packages that support N branches (FR-PKG-02). The page
//     filters the (short) list itself, so this parameter is not required.
// Gym registration (out of scope here) sends the chosen package id and requested branch count;
// the backend must validate the branch limit there (FR-PKG-03).
// When the Admin changes packages, the backend should trigger revalidation of PACKAGES_CACHE_TAG.
//
// Mock data: mock/ (dev only). Delete that folder and the isMockDataEnabled() branch below to go live.

export const PACKAGES_CACHE_TAG = 'platform-packages';

/** Active platform packages. Throws when the API can't be reached (errors are not cached). */
export async function getActivePlatformPackages(): Promise<PlatformPackage[]> {
  'use cache';
  cacheTag(PACKAGES_CACHE_TAG);
  cacheLife('hours');
  const packages = isMockDataEnabled()
    ? await (await import('./mock/mock-packages')).mockFetchPackages()
    : await apiClient.get<PlatformPackage[]>('/public/platform-packages');
  // Never list inactive packages, whatever the source returns.
  return packages.filter((pkg) => pkg.isActive);
}
