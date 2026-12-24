import { NextResponse, type NextRequest } from 'next/server';
import { isLocale, defaultLocale } from '@/shared/i18n/config';
import { logout } from '../api/auth-api';
import { authPath, isPortalPath } from './navigation';
import { REFRESH_COOKIE, clearSessionOn } from './session';

const REASONS = new Set(['expired', 'deactivated']);

/**
 * GET /{locale}/login/end-session: forgets a session the backend no longer accepts (pages can't
 * delete cookies) and opens the login page with the reason. Cancels the refresh token too.
 */
export async function endSession(request: NextRequest, rawLocale: string): Promise<NextResponse> {
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const query = request.nextUrl.searchParams;
  const reason = query.get('reason');
  const next = query.get('next');
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) await logout(refreshToken);
  const response = NextResponse.redirect(
    new URL(
      authPath(locale, 'login', {
        reason: reason && REASONS.has(reason) ? reason : null,
        next: isPortalPath(next) ? next : null,
      }),
      request.url
    )
  );
  clearSessionOn(response.cookies);
  return response;
}
