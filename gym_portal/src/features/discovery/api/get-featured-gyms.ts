import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { FeaturedGymsResult, GymPreview } from '../types';
import { mockGyms } from './mock-gyms';

// Public listings must never include inactive gyms, whatever the data source returns.
export function onlyActiveGyms(gyms: GymPreview[]): GymPreview[] {
  return gyms.filter((gym) => gym.isActive);
}

// A few active gyms for the landing page preview.
export async function getFeaturedGyms(limit = 3): Promise<FeaturedGymsResult> {
  // TODO(api): the backend has no public gym discovery endpoint yet. When it does, fetch with
  // `apiClient.get<GymPreview[]>('/public/gyms?status=active&limit=…')` (cached with 'use cache')
  // and return { gyms: onlyActiveGyms(result).slice(0, limit), source: 'api' }.
  if (isMockDataEnabled()) {
    return { gyms: onlyActiveGyms(mockGyms).slice(0, limit), source: 'mock' };
  }
  return { gyms: [], source: 'api' };
}
