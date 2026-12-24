// Gym websites live on subdomains of the platform: `{subdomain}.{ROOT_DOMAIN}`.
// This is the only place that maps hostnames to gyms; the proxy, pages and metadata all use it.
//
// NEXT_PUBLIC_ROOT_DOMAIN is the platform host, with port when not 80/443, e.g.
// `platform-domain.com` in production. Locally it defaults to `localhost:3000`: browsers send
// `*.localhost` to this machine, so `sample-gym-a.localhost:3000` works without DNS changes.
// Production needs a wildcard DNS record (*.platform-domain.com) and a host/TLS setup that
// accepts every subdomain.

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
 * The gym subdomain a request was made to, or null for the platform itself (root domain, `www`,
 * reserved names, IP addresses and unknown hosts). The port is ignored.
 */
export function subdomainFromHost(host: string | null): string | null {
  if (!host) return null;
  const hostname = host.split(':')[0].toLowerCase();
  if (!hostname.endsWith(`.${ROOT_HOSTNAME}`)) return null;
  const label = hostname.slice(0, -(ROOT_HOSTNAME.length + 1));
  return isValidSubdomain(label) ? label : null;
}

/** Public origin of a gym's website, e.g. https://alpha.platform-domain.com */
export const siteOrigin = (subdomain: string) => `${PROTOCOL}://${subdomain}.${ROOT_DOMAIN}`;

/** Absolute URL of a page on a gym's website. */
export const siteUrl = (subdomain: string, path = '/') =>
  `${siteOrigin(subdomain)}${path === '/' ? '' : path}`;

/** The platform's own website (main domain). */
export const platformOrigin = `${PROTOCOL}://${ROOT_DOMAIN}`;
