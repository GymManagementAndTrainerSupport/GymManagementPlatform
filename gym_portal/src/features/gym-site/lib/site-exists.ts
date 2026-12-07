import { isMockDataEnabled } from '@/shared/lib/mock-data';

// Used by the proxy to answer unknown or non-public gym hosts with a real 404 before any page
// renders. Answers are kept for a minute per subdomain (bounded), so this is not a backend call
// on every request. If the backend can't be reached, the site is assumed to exist so the page can
// show its own "temporarily unavailable" state instead of a wrong 404.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const TTL_MS = 60_000;
const MAX_ENTRIES = 5_000;
const known = new Map<string, { exists: boolean; expires: number }>();

export async function gymSiteExists(subdomain: string): Promise<boolean> {
  const hit = known.get(subdomain);
  if (hit && hit.expires > Date.now()) return hit.exists;

  let exists = true;
  if (isMockDataEnabled()) {
    exists =
      (await (await import('../api/mock/mock-gym-sites')).mockGetGymSite(subdomain)) !== null;
  } else {
    try {
      const response = await fetch(`${API_URL}/public/sites/${encodeURIComponent(subdomain)}`, {
        method: 'HEAD',
        signal: AbortSignal.timeout(3_000),
      });
      exists = response.status !== 404;
    } catch {
      exists = true;
    }
  }
  if (known.size >= MAX_ENTRIES) known.delete(known.keys().next().value!);
  known.set(subdomain, { exists, expires: Date.now() + TTL_MS });
  return exists;
}
