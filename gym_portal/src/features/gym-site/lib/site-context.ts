import { headers } from 'next/headers';
import { cache } from 'react';
import { getDictionary, type Dictionary } from '@/shared/i18n/get-dictionary';
import { getGymSite } from '../api/gym-site-api';
import { isSiteTemplateId, type GymSite, type SitePageKey, type SiteTemplateId } from '../types';
import {
  buildGymSiteHref,
  platformOrigin,
  siteBasePath,
  siteOrigin,
  usesPathFallback,
} from './host';

export type GymSiteDictionary = Dictionary['gymSite'];
export type NavItem = { key: SitePageKey; label: string; href: string };

export type SiteContext = {
  site: GymSite;
  template: SiteTemplateId;
  /** True when a template other than the saved one is being previewed (`?template=`). */
  preview: boolean;
  origin: string;
  t: GymSiteDictionary;
  /** Link to a page of this site; keeps the preview template while previewing. */
  href: (path: string) => string;
  /** Pages that have published content, in menu order. */
  nav: NavItem[];
  /** The platform's shared sign-in page, remembering this gym (`?gym=`). */
  signInHref: string;
};

/** Which pages have something to show. Empty pages are left out of the navigation. */
export function availablePages(site: GymSite): Record<SitePageKey, boolean> {
  return {
    home: true,
    about: true,
    branches: site.branches.length > 0,
    branch: site.branches.length > 0,
    membership: site.plans.length > 0,
    trainers: site.trainers.length > 0,
    gallery: site.gallery.length > 0,
    faq: site.faqs.length > 0 || site.policies.length > 0,
    contact: true,
  };
}

/**
 * The website for one request: the gym is the one the host resolved to (`subdomain`), and
 * `view` is `live` or a template being previewed. Cached per request; site data is cached per gym.
 */
export const getSiteContext = cache(
  async (subdomain: string, view: string): Promise<SiteContext | null> => {
    const site = await getGymSite(subdomain);
    if (!site) return null;
    const preview = view !== 'live' && isSiteTemplateId(view) && view !== site.website.template;
    const template: SiteTemplateId = isSiteTemplateId(view) ? view : site.website.template;
    const t = (await getDictionary(site.website.locale)).gymSite;
    const requestHost = (await headers()).get('host');
    const pathMode = usesPathFallback(requestHost);
    const basePath = pathMode ? siteBasePath(site.gym.subdomain, preview ? template : 'live') : '';
    const href = (path: string) => buildGymSiteHref({ path, basePath, preview, template });
    const origin = pathMode
      ? `https://${requestHost ?? platformOrigin.replace(/^https?:\/\//, '')}`
      : siteOrigin(site.gym.subdomain);
    const signInBase = pathMode ? '' : platformOrigin;
    const pages = availablePages(site);
    const order: [SitePageKey, string, string][] = [
      ['home', t.nav.home, '/'],
      ['about', t.nav.about, '/about'],
      ['branches', t.nav.branches, '/branches'],
      ['membership', t.nav.membership, '/membership'],
      ['trainers', t.nav.trainers, '/trainers'],
      ['gallery', t.nav.gallery, '/gallery'],
      ['faq', t.nav.faq, '/faq'],
      ['contact', t.nav.contact, '/contact'],
    ];
    return {
      site,
      template,
      preview,
      origin,
      t,
      href,
      nav: order
        .filter(([key]) => pages[key])
        .map(([key, label, path]) => ({ key, label, href: href(path) })),
      signInHref: `${signInBase}/${site.website.locale}/login?gym=${encodeURIComponent(site.gym.subdomain)}`,
    };
  }
);
