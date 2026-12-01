import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

// Runs before every page. For now: make sure every URL starts with a language (/en or /am).
// Later: redirect logged-out users away from (app) pages and check roles.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split('/')[1] ?? '';
  if (isLocale(firstSegment)) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next|api|favicon.ico|.*\\..*).*)'],
};
