import { NextResponse, type NextRequest } from 'next/server';
import { canAccessArea } from '@/shared/lib/rbac';
import { refresh } from '../api/auth-api';
import { authRoutes } from '@/shared/config/routes';
import { isLocale } from '@/shared/i18n/config';
import { authPath, areaOfPath, portalHome } from './navigation';
import {
  ACCESS_COOKIE,
  CONTEXT_COOKIE,
  REFRESH_COOKIE,
  clearSessionOn,
  decodeContext,
  writeSession,
} from './session';

/**
 * The portals (/{locale}/owner|trainer|member/...) need a session. Runs in the proxy, before the
 * page: no session sends the visitor to sign in (keeping where they were going); an expired
 * access token is renewed with the refresh token, which the backend rotates (FR-ACC-02); a
 * refused refresh (expired, or the account deactivated: FR-ACC-15) ends the session. The gym and
 * role only steer navigation here; the backend authorizes every request (FR-ACC-12).
 * The signed-in auth pages (choose gym and role, set a password) get the same renewal.
 * Returns null for every other path.
 */
export async function guardSession(request: NextRequest): Promise<NextResponse | null> {
  const { pathname, search } = request.nextUrl;
  const portal = areaOfPath(pathname);
  const [, first = '', ...rest] = pathname.replace(/\/$/, '').split('/');
  const sessionPage =
    isLocale(first) &&
    [authRoutes.continue, authRoutes.changePassword].includes(`/${rest.join('/')}` as never);
  if (!portal && !sessionPage) return null;
  const locale = portal?.locale ?? (isLocale(first) ? first : 'en');
  const next = portal ? `${pathname}${search}` : null;
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  let context = decodeContext(request.cookies.get(CONTEXT_COOKIE)?.value);
  let response: NextResponse | null = null;

  if (!request.cookies.get(ACCESS_COOKIE)) {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (!refreshToken) return to(authPath(locale, 'login', { next }));
    const renewed = await refresh(refreshToken);
    if (!renewed.ok) {
      const ended = to(
        authPath(locale, 'login', {
          reason: renewed.reason === 'deactivated' ? 'deactivated' : 'expired',
          next: renewed.reason === 'deactivated' ? null : next,
        })
      );
      clearSessionOn(ended.cookies);
      return ended;
    }
    // The page rendering now must already see the new tokens, and the browser keeps them.
    const headers = new Headers(request.headers);
    const jar = request.cookies;
    jar.set(ACCESS_COOKIE, renewed.tokens.accessToken);
    jar.set(REFRESH_COOKIE, renewed.tokens.refreshToken);
    headers.set('cookie', jar.toString());
    response = NextResponse.next({ request: { headers } });
    writeSession(response.cookies, renewed.tokens, renewed.relationship);
    context = renewed.relationship
      ? { relationshipId: renewed.relationship.id, role: renewed.relationship.role }
      : null;
  }

  // No gym and role chosen yet: the continue page sorts it out.
  // A chosen role that doesn't open this portal: redirect back to the user's own portal.
  if (portal) {
    if (!context) {
      const redirect = to(authPath(locale, 'continue', { next }));
      if (response) for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
      return redirect;
    }
    if (!canAccessArea(context.role, portal.area)) {
      const home = portalHome(locale, context.role);
      const redirect = to(home ?? authPath(locale, 'continue', { next }));
      if (response) for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
      return redirect;
    }
  }
  return response ?? NextResponse.next();
}
