import { NextResponse, type NextRequest } from 'next/server';
import { guardSession } from '@/features/auth/lib/guard';
import {
  isValidSubdomain,
  siteBasePath,
  siteOrigin,
  subdomainFromHost,
  usesPathFallback,
} from '@/features/gym-site/lib/host';
import { gymSiteExists } from '@/features/gym-site/lib/site-exists';
import { trainerProfileExists } from '@/features/trainer-directory/lib/trainer-exists';
import { isSiteTemplateId } from '@/features/gym-site/types';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { isMockDataEnabled } from '@/shared/lib/mock-data';

const GYM_PROFILE = /^\/(?:en|am)\/gyms\/([^/]+)\/?$/;
const TRAINER_PROFILE = /^\/(en|am)\/trainers\/([^/]+)\/?$/;

// Runs before every page.
// 1. Gym websites: `{gym}.{root domain}/path` is served from /sites/{gym}/{view}/path, where view
//    is `live` or a template being previewed with ?template=. The visitor's URL doesn't change.
//    Hosts that match no public gym website get a 404.
// 2. The internal /sites/... paths are not served on the platform's own domain.
// 3. A gym's profile link in the platform directory (/{locale}/gyms/{gym}) opens its website;
//    trainer profiles that are not public get a 404.
// 4. Portals (owner, trainer, member) need a signed-in session with a gym and role that opens
//    them; expired access tokens are renewed with the refresh token (features/auth/lib/guard).
// 5. Platform pages: every URL starts with a language (/en or /am).
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const host = request.headers.get('host');
  const pathFallback = usesPathFallback(host);

  const subdomain = subdomainFromHost(host);
  if (subdomain) {
    // Unknown, inactive, suspended or unpublished gym, or a development-only page (template
    // picker, sample payment page) without sample data: a real 404 page.
    const devOnly =
      (pathname === '/templates' || pathname === '/join-checkout') && !isMockDataEnabled();
    if (devOnly || !(await gymSiteExists(subdomain))) {
      return NextResponse.rewrite(new URL('/sites/unavailable', request.url));
    }
    const template = searchParams.get('template');
    const view = template && isSiteTemplateId(template) ? template : 'live';
    const url = request.nextUrl.clone();
    url.pathname = `/sites/${subdomain}/${view}${pathname === '/' ? '' : pathname}`;
    return NextResponse.rewrite(url);
  }

  if (pathname === '/sites' || pathname.startsWith('/sites/')) {
    const gym = pathname.split('/')[2] ?? '';
    if (pathFallback && gym !== 'unavailable') {
      if (!isValidSubdomain(gym) || !(await gymSiteExists(gym))) {
        return NextResponse.rewrite(new URL('/sites/unavailable', request.url));
      }
      return;
    }
    if (pathFallback && gym === 'unavailable') return;
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}/gyms`;
    return NextResponse.redirect(isValidSubdomain(gym) ? siteOrigin(gym) : url);
  }

  const profile = GYM_PROFILE.exec(pathname);
  if (profile && isValidSubdomain(profile[1])) {
    if (pathFallback) {
      if (!(await gymSiteExists(profile[1]))) {
        return NextResponse.rewrite(new URL('/sites/unavailable', request.url));
      }
      const template = searchParams.get('template');
      const view = template && isSiteTemplateId(template) ? template : 'live';
      const url = request.nextUrl.clone();
      url.pathname = siteBasePath(profile[1], view);
      return NextResponse.redirect(url);
    }
    return NextResponse.redirect(siteOrigin(profile[1]));
  }

  // Trainer profiles that are not public (unknown, hidden, inactive gym): a real 404.
  const trainer = TRAINER_PROFILE.exec(pathname);
  if (trainer && trainer[2] !== 'unavailable' && !(await trainerProfileExists(trainer[2]))) {
    return NextResponse.rewrite(new URL(`/${trainer[1]}/trainers/unavailable`, request.url));
  }

  // Portals and signed-in auth pages: a session is required, renewed here when it has expired.
  const guarded = await guardSession(request);
  if (guarded) return guarded;

  const firstSegment = pathname.split('/')[1] ?? '';
  if (isLocale(firstSegment)) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next|api|favicon.ico|.*\\..*).*)'],
};
