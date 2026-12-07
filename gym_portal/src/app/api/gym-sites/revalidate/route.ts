import { revalidateTag } from 'next/cache';
import { isValidSubdomain, siteCacheTag } from '@/features/gym-site';

// Called by the backend after a gym publishes changes to its website (profile, branding, branches,
// hours, plans, trainers, photos, FAQs, template), so the cached copy of that one gym is refreshed.
//   POST /api/gym-sites/revalidate   { "subdomain": "alpha" }
//   Header: x-revalidate-secret: <GYM_SITE_REVALIDATE_SECRET>
export async function POST(request: Request) {
  const secret = process.env.GYM_SITE_REVALIDATE_SECRET;
  if (!secret || request.headers.get('x-revalidate-secret') !== secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { subdomain?: unknown } | null;
  const subdomain = typeof body?.subdomain === 'string' ? body.subdomain.toLowerCase() : '';
  if (!isValidSubdomain(subdomain))
    return Response.json({ error: 'Invalid subdomain' }, { status: 400 });
  revalidateTag(siteCacheTag(subdomain), 'max');
  return Response.json({ revalidated: subdomain });
}
