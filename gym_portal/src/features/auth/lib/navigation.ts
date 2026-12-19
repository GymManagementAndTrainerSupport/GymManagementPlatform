import { isValidSubdomain } from '@/features/gym-site/lib/host';
import { authRoutes } from '@/shared/config/routes';
import { isLocale, type Locale } from '@/shared/i18n/config';
import { canAccessArea, isArea, type Area } from '@/shared/lib/rbac';
import { localizedPath } from '@/shared/i18n/localized-path';
import type { Role } from '../types';

// Where a signed-in person goes. A navigation aid only: the backend authorizes every request.

/** The portal for a role. Every role maps to its own portal area. */
const PORTAL: Record<Role, Area> = {
  PLATFORM_ADMIN: 'admin',
  OWNER: 'owner',
  MANAGER: 'manager',
  RECEPTIONIST: 'desk',
  TRAINER: 'trainer',
  MEMBER: 'member',
};

export const portalArea = (role: Role): Area | null => PORTAL[role] ?? null;

export function portalHome(locale: Locale, role: Role): string | null {
  const area = portalArea(role);
  return area ? `/${locale}/${area}/dashboard` : null;
}

/** The portal area a path belongs to: /{locale}/{area}[/...]. */
export function areaOfPath(pathname: string): { locale: Locale; area: Area } | null {
  const [, locale, area] = pathname.split('/');
  return locale && isLocale(locale) && area && isArea(area) ? { locale, area } : null;
}

const SAFE_PATH = /^\/(?:en|am)\/[a-z0-9-]+(?:\/[A-Za-z0-9._~-]+)*\/?(?:\?[A-Za-z0-9._~=&%-]*)?$/;

/** A plain same-site path: the allowed characters and no `.` or `..` segments. */
const plainPath = (value: string) =>
  value.length <= 512 &&
  SAFE_PATH.test(value) &&
  !value
    .split('?')[0]
    .split('/')
    .some((segment) => segment === '.' || segment === '..');

/**
 * A return path after signing in, or null. Only same-site portal paths the role may open: no
 * other hosts, protocols, `//`, backslashes or encoded tricks (open-redirect protection).
 */
export function safeNext(next: unknown, role: Role): string | null {
  if (typeof next !== 'string' || !plainPath(next)) return null;
  const target = areaOfPath(next.split('?')[0]);
  return target && canAccessArea(role, target.area) ? next : null;
}

/** A path that may be carried to the login page as `next` (any portal path). */
export function isPortalPath(next: unknown): next is string {
  return typeof next === 'string' && plainPath(next) && areaOfPath(next.split('?')[0]) !== null;
}

/** The gym website someone came from (`?gym=`), validated as a subdomain label. */
export const gymHint = (value: unknown): string | null =>
  typeof value === 'string' && isValidSubdomain(value) ? value : null;

/** An auth page path with the `next` and `gym` it should carry on. */
export function authPath(
  locale: Locale,
  route: keyof typeof authRoutes,
  params: {
    next?: string | null;
    gym?: string | null;
    [key: string]: string | null | undefined;
  } = {}
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const search = query.toString();
  return `${localizedPath(locale, authRoutes[route])}${search ? `?${search}` : ''}`;
}
