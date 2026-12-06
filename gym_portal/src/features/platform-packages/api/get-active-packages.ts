import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { PlatformPackagesResult } from '../types';
import { mockPackages } from './mock-packages';

// Active platform packages, in the order the platform configures them.
export async function getActivePlatformPackages(limit?: number): Promise<PlatformPackagesResult> {
  // TODO(api): the backend has no platform package endpoint yet. When it does, fetch with
  // `apiClient.get<PlatformPackage[]>('/public/platform-packages?status=active')` (cached with
  // 'use cache'), keep only `isActive`, and return { packages, source: 'api' }.
  if (isMockDataEnabled()) {
    const active = mockPackages.filter((pkg) => pkg.isActive);
    return { packages: limit ? active.slice(0, limit) : active, source: 'mock' };
  }
  return { packages: [], source: 'api' };
}
