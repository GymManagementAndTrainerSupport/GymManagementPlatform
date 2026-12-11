import type { Locale } from './config';

// Every page lives under /[locale]. Use this instead of hand-writing `/${locale}...`.
export function localizedPath(locale: Locale, path: string): string {
  if (path === '/' || path === '') return `/${locale}`;
  return `/${locale}${path.startsWith('/') ? path : `/${path}`}`;
}

// True when `pathname` is `path` or a page below it. The home path only matches itself.
export function isActivePath(pathname: string, locale: Locale, path: string): boolean {
  const target = localizedPath(locale, path);
  const current = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (path === '/') return current === target;
  return current === target || current.startsWith(`${target}/`);
}
