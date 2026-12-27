// Gym websites live on subdomains of the platform: `{subdomain}.{ROOT_DOMAIN}`.
// This is the only place that maps hostnames to gyms; the proxy, pages and metadata all use it.
//
// NEXT_PUBLIC_ROOT_DOMAIN is the platform host, with port when not 80/443, e.g.
// `platform-domain.com` in production. Locally it defaults to `localhost:3000`: browsers send
// `*.localhost` to this machine, so `sample-gym-a.localhost:3000` works without DNS changes.
// Production needs a wildcard DNS record (*.platform-domain.com) and a host/TLS setup that
// accepts every subdomain. On hosts without wildcard subdomains (such as `*.vercel.app`), or
// when NEXT_PUBLIC_GYM_SITE_MODE=path, the app automatically falls back to `/sites/{gym}/live`.

export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? 'localhost:3000').toLowerCase();
const ROOT_HOSTNAME = ROOT_DOMAIN.split(':')[0];
const PROTOCOL =
  ROOT_HOSTNAME === 'localhost' || ROOT_HOSTNAME.endsWith('.localhost') ? 'http' : 'https';

/** Subdomains that never belong to a gym. */
const RESERVED = new Set([
  'www',
  'app',
  'api',
  'admin',
  'portal',
  'mail',
  'static',
  'assets',
  'cdn',
]);
/** One DNS label: lowercase letters, digits and inner hyphens. */
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export const isValidSubdomain = (value: string) => LABEL.test(value) && !RESERVED.has(value);

/**
 * Returns true when gym sites should be served via path-based routes (`/sites/{gym}/live`)
 * instead of wildcard subdomains (for example on `*.vercel.app` deployments or when
 * `NEXT_PUBLIC_GYM_SITE_MODE=path`).
 */
export function usesPathFallback(host?: string | null): boolean {
  if (process.env.NEXT_PUBLIC_GYM_SITE_MODE === 'path') return true;
  if (process.env.NEXT_PUBLIC_GYM_SITE_MODE === 'subdomain') return false;
  const candidate = (host ?? ROOT_DOMAIN).split(':')[0].toLowerCase();
  return candidate.endsWith('.vercel.app');
}

/**
 * The gym subdomain a request was made to, or null for the platform itself (root domain, `www`,
 * reserved names, IP addresses and unknown hosts). The port is ignored.
 */
export function subdomainFromHost(host: string | null): string | null {
  if (!host) return null;
  if (usesPathFallback(host)) return null;
  const hostname = host.split(':')[0].toLowerCase();
  if (!hostname.endsWith(`.${ROOT_HOSTNAME}`)) return null;
  const label = hostname.slice(0, -(ROOT_HOSTNAME.length + 1));
  return isValidSubdomain(label) ? label : null;
}

/** Public origin of a gym's website, e.g. https://alpha.platform-domain.com */
export const siteOrigin = (subdomain: string) => `${PROTOCOL}://${subdomain}.${ROOT_DOMAIN}`;

/** Base path prefix when rendered in path-based fallback mode. */
export const siteBasePath = (subdomain: string, view = 'live') => `/sites/${subdomain}/${view}`;

/** Builds a link path inside a gym site, preserving path-based prefix and template preview mode. */
export function buildGymSiteHref({
  path,
  basePath = '',
  preview = false,
  template,
}: {
  path: string;
  basePath?: string;
  preview?: boolean;
  template?: string;
}): string {
  const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  const fullPath = basePath ? `${basePath}${normalizedPath}` || basePath : path || '/';
  return preview && template ? `${fullPath}?template=${encodeURIComponent(template)}` : fullPath;
}

/** Absolute URL of a page on a gym's website. */
export const siteUrl = (subdomain: string, path = '/') =>
  usesPathFallback()
    ? `${platformOrigin}${siteBasePath(subdomain)}${path === '/' ? '' : path}`
    : `${siteOrigin(subdomain)}${path === '/' ? '' : path}`;

/** The platform's own website (main domain). */
export const platformOrigin = `${PROTOCOL}://${ROOT_DOMAIN}`;
