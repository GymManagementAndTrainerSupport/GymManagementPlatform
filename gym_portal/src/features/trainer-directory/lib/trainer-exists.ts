import { isMockDataEnabled } from '@/shared/lib/mock-data';

// Used by the proxy so unknown, hidden or inactive-gym trainer profiles get a real 404 before the
// page streams. Answers are kept for a minute per profile (bounded). If the backend can't be
// reached, the profile is assumed to exist so the page shows its own error instead of a wrong 404.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const TTL_MS = 60_000;
const MAX_ENTRIES = 5_000;
const known = new Map<string, { exists: boolean; expires: number }>();

export async function trainerProfileExists(slug: string): Promise<boolean> {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return false;
  const hit = known.get(slug);
  if (hit && hit.expires > Date.now()) return hit.exists;

  let exists = true;
  if (isMockDataEnabled()) {
    exists = (await (await import('../api/mock/mock-trainers')).mockGetTrainer(slug)) !== null;
  } else {
    try {
      const response = await fetch(`${API_URL}/public/trainers/${encodeURIComponent(slug)}`, {
        method: 'HEAD',
        signal: AbortSignal.timeout(3_000),
      });
      exists = response.status !== 404;
    } catch {
      exists = true;
    }
  }
  if (known.size >= MAX_ENTRIES) known.delete(known.keys().next().value!);
  known.set(slug, { exists, expires: Date.now() + TTL_MS });
  return exists;
}
