import { cacheLife } from 'next/cache';
import {
  Barlow,
  Barlow_Condensed,
  Cormorant_Garamond,
  Jost,
  Libre_Franklin,
  Source_Sans_3,
} from 'next/font/google';
import type { ReactNode } from 'react';
import type { SiteContext } from '../lib/site-context';
import type { SitePageKey, SiteTemplateId } from '../types';

// Each template brings its own type pairing. Fonts are not preloaded: a page only downloads the
// files of the template it renders.
const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-barlow-condensed',
  display: 'swap',
  preload: false,
});
const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-barlow',
  display: 'swap',
  preload: false,
});
const libreFranklin = Libre_Franklin({
  subsets: ['latin'],
  variable: '--font-libre-franklin',
  display: 'swap',
  preload: false,
});
const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-source-sans',
  display: 'swap',
  preload: false,
});
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
  preload: false,
});
const jost = Jost({ subsets: ['latin'], variable: '--font-jost', display: 'swap', preload: false });

/** Font variables plus the two roles every template uses: font-site-display and font-site-body. */
export const templateFonts: Record<SiteTemplateId, string> = {
  modern: `${barlowCondensed.variable} ${barlow.variable} [--site-display:var(--font-barlow-condensed)] [--site-body:var(--font-barlow)]`,
  classic: `${libreFranklin.variable} ${sourceSans.variable} [--site-display:var(--font-libre-franklin)] [--site-body:var(--font-source-sans)]`,
  boutique: `${cormorant.variable} ${jost.variable} [--site-display:var(--font-cormorant)] [--site-body:var(--font-jost)]`,
};

export type TemplatePageProps = { ctx: SiteContext; page: SitePageKey; branchId?: string };
export type ShellProps = { ctx: SiteContext; current: SitePageKey; children: ReactNode };

/** A website template: its own frame (header, footer) and its own layout for every page. */
export type SiteTemplate = {
  Shell: (props: ShellProps) => ReactNode | Promise<ReactNode>;
  Page: (props: TemplatePageProps) => ReactNode | Promise<ReactNode>;
};

/** Cached so the footer year doesn't make every page dynamic. */
export async function copyrightYear() {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

/** Visible page title for a page key (the home page uses the gym name). */
export function pageTitle(ctx: SiteContext, page: SitePageKey): string {
  const { t, site } = ctx;
  const titles: Record<SitePageKey, string> = {
    home: site.gym.name,
    about: t.sections.about,
    branches: t.sections.branches,
    branch: t.sections.branches,
    membership: t.sections.membership,
    trainers: t.sections.trainers,
    gallery: t.sections.gallery,
    faq: t.sections.faq,
    contact: t.sections.contact,
  };
  return titles[page];
}
