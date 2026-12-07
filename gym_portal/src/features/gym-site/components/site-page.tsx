import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { JoinGymProvider } from '../join';
import { fill } from '../lib/content';
import { getSiteContext } from '../lib/site-context';
import { brandVariables } from '../lib/theme';
import { templates } from '../templates';
import { pageTitle, templateFonts } from '../templates/shared';
import type { SitePageKey } from '../types';

/** Route params of every gym page; `branchId` only on a branch's own page. */
export type SiteParams = Promise<{ site: string; view: string; branchId?: string }>;

const PATHS: Record<Exclude<SitePageKey, 'branch'>, string> = {
  home: '/',
  about: '/about',
  branches: '/branches',
  membership: '/membership',
  trainers: '/trainers',
  gallery: '/gallery',
  faq: '/faq',
  contact: '/contact',
};

/**
 * Brand colours, template fonts and language for everything inside one gym's website. The
 * variables come from validated colours only (lib/theme.ts). Unknown sites render the bare
 * children so the not-found page can show.
 */
export async function SiteFrame({
  params,
  children,
}: {
  params: SiteParams;
  children: React.ReactNode;
}) {
  const { site: subdomain, view } = await params;
  const ctx = await getSiteContext(subdomain, view);
  if (!ctx) return <div className="min-h-dvh bg-white font-sans text-zinc-900">{children}</div>;
  return (
    <div
      lang={ctx.site.website.locale}
      style={brandVariables(ctx.site.website.primaryColor, ctx.site.website.secondaryColor)}
      className={`${templateFonts[ctx.template]} font-site-body antialiased`}
    >
      {children}
    </div>
  );
}

type SitePageProps = { params: SiteParams; page: SitePageKey };

/**
 * One page of a gym's website, rendered with the gym's template (or the one being previewed).
 * Wrapped in its own Suspense boundary so moving between pages can start instantly.
 */
export function SitePage(props: SitePageProps) {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-dvh" />}>
      <SitePageContent {...props} />
    </Suspense>
  );
}

async function SitePageContent({ params, page }: SitePageProps) {
  // Rendered per request: which gym this is depends on the host, and so does the metadata.
  await connection();
  const { site: subdomain, view, branchId } = await params;
  const ctx = await getSiteContext(subdomain, view);
  if (!ctx) notFound();
  if (page === 'branch' && !ctx.site.branches.some((branch) => branch.id === branchId)) notFound();
  const { Shell, Page } = templates[ctx.template];
  const { site, t } = ctx;
  return (
    // Every "Join" call to action on the page opens the same join modal.
    <JoinGymProvider
      template={ctx.template}
      previewTemplate={ctx.preview ? ctx.template : null}
      gym={{
        name: site.gym.name,
        logo: site.gym.logo,
        locale: site.website.locale,
        contactHref: ctx.href('/contact'),
      }}
      t={t.join}
    >
      <Shell ctx={ctx} current={page === 'branch' ? 'branches' : page}>
        <Page ctx={ctx} page={page} branchId={branchId} />
      </Shell>
    </JoinGymProvider>
  );
}

/** Title, description, canonical URL and sharing data from the gym's own information. */
export async function siteMetadata(params: SiteParams, page: SitePageKey): Promise<Metadata> {
  const { site: subdomain, view, branchId } = await params;
  const ctx = await getSiteContext(subdomain, view);
  // Unknown or non-public gym, or a branch of another gym: a real 404 for crawlers (metadata is
  // resolved before the page streams for them); visitors see the same not-found page.
  if (!ctx) notFound();
  const { site, t } = ctx;
  const branch = page === 'branch' ? site.branches.find((b) => b.id === branchId) : null;
  if (page === 'branch' && !branch) notFound();
  const path = page === 'branch' ? `/branches/${branchId}` : PATHS[page];
  const title =
    page === 'home'
      ? `${site.gym.name} | ${site.gym.tagline ?? t.meta.homeSuffix}`
      : fill(t.meta.pageTitle, { page: branch?.name ?? pageTitle(ctx, page), gym: site.gym.name });
  const description = site.gym.description ?? fill(t.meta.description, { gym: site.gym.name });
  const image = site.gym.heroImage;

  return {
    metadataBase: new URL(ctx.origin),
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: site.gym.name,
      title,
      description,
      url: path,
      locale: site.website.locale,
      images: image ? [{ url: image.url, alt: image.alt }] : undefined,
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description },
    icons: site.gym.logo ? { icon: site.gym.logo.url } : undefined,
    // Template previews are for the gym's manager, not for search engines.
    robots: ctx.preview ? { index: false, follow: false } : undefined,
  };
}
