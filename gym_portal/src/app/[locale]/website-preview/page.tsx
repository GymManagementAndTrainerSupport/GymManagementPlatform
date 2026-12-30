import { connection } from 'next/server';
import { Suspense } from 'react';
import { requirePortalSession } from '@/features/auth';
import { JoinGymProvider } from '@/features/gym-site/join';
import { availablePages, type SiteContext } from '@/features/gym-site/lib/site-context';
import { brandVariables } from '@/features/gym-site/lib/theme';
import { templates } from '@/features/gym-site/templates';
import { templateFonts } from '@/features/gym-site/templates/shared';
import {
  isSiteTemplateId,
  type GymSite,
  type SitePageKey,
  type SiteTemplateId,
} from '@/features/gym-site/types';
import {
  buildSiteFromWebsiteConfig,
  getAuthorizedPreviewDraft,
  getManagerWebsiteData,
} from '@/features/manager/website';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';

const PREVIEW_PAGES: readonly SitePageKey[] = [
  'home',
  'about',
  'branches',
  'branch',
  'membership',
  'trainers',
  'gallery',
  'faq',
  'contact',
];

function parsePageKey(value: string | undefined): SitePageKey {
  if (value && (PREVIEW_PAGES as readonly string[]).includes(value)) {
    return value as SitePageKey;
  }
  return 'home';
}

function pageKeyFromHref(path: string): { page: SitePageKey; branchId?: string } {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/about') return { page: 'about' };
  if (clean === '/branches') return { page: 'branches' };
  if (clean.startsWith('/branches/')) {
    return { page: 'branch', branchId: decodeURIComponent(clean.slice('/branches/'.length)) };
  }
  if (clean === '/membership') return { page: 'membership' };
  if (clean === '/trainers') return { page: 'trainers' };
  if (clean === '/gallery') return { page: 'gallery' };
  if (clean === '/faq') return { page: 'faq' };
  if (clean === '/contact') return { page: 'contact' };
  return { page: 'home' };
}

type WebsitePreviewProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    draft?: string;
    template?: string;
    page?: string;
    branchId?: string;
    embed?: string;
  }>;
};

export default function WebsitePreviewPage({ params, searchParams }: WebsitePreviewProps) {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-dvh bg-zinc-950" />}>
      <WebsitePreviewContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function WebsitePreviewContent({ params, searchParams }: WebsitePreviewProps) {
  await connection();
  const { locale: rawLocale } = await params;
  const {
    draft,
    template: rawTemplate,
    page: rawPage,
    branchId: rawBranchId,
    embed,
  } = await searchParams;
  const isMobileEmbed = embed === 'mobile';
  const locale: Locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'manager');
  const gymId = session.gym?.id ?? 'mock-gym-a';
  const subdomain =
    session.gym?.subdomain ?? (gymId === 'mock-gym-b' ? 'sample-gym-b' : 'sample-gym-a');

  let site: GymSite | null = draft ? getAuthorizedPreviewDraft(draft, gymId) : null;
  if (!site) {
    try {
      const data = await getManagerWebsiteData({
        gymId,
        gymName: session.gym?.name,
        subdomain,
      });
      site = buildSiteFromWebsiteConfig(data.baseSite, data.config, data.activeBranches);
    } catch {
      site = null;
    }
  }

  if (!site) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-950 p-6 text-center text-white">
        <div className="max-w-md space-y-2 border border-white/15 bg-white/5 p-6">
          <h1 className="text-lg font-semibold">Preview unavailable</h1>
          <p className="text-sm text-white/65">
            This preview draft expired or is no longer accessible. Return to Gym Website and click
            Preview Website again.
          </p>
        </div>
      </div>
    );
  }

  const template: SiteTemplateId =
    rawTemplate && isSiteTemplateId(rawTemplate) ? rawTemplate : site.website.template;
  const effectiveSite: GymSite =
    template === site.website.template ? site : { ...site, website: { ...site.website, template } };

  const page = parsePageKey(rawPage);
  const branchId =
    page === 'branch' && rawBranchId && effectiveSite.branches.some((b) => b.id === rawBranchId)
      ? rawBranchId
      : effectiveSite.branches[0]?.id;

  const t = (await getDictionary(effectiveSite.website.locale)).gymSite;
  const pages = availablePages(effectiveSite);

  const previewHref = (path: string) => {
    const mapped = pageKeyFromHref(path);
    const query = new URLSearchParams();
    if (draft) query.set('draft', draft);
    if (rawTemplate && isSiteTemplateId(rawTemplate)) query.set('template', rawTemplate);
    query.set('page', mapped.page);
    if (mapped.branchId) query.set('branchId', mapped.branchId);
    if (isMobileEmbed) query.set('embed', 'mobile');
    return `/${locale}/website-preview?${query.toString()}`;
  };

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

  const ctx: SiteContext = {
    site: effectiveSite,
    template,
    preview: true,
    origin: `/${locale}/website-preview`,
    t,
    href: previewHref,
    nav: order
      .filter(([key]) => pages[key])
      .map(([key, label, path]) => ({ key, label, href: previewHref(path) })),
    signInHref: `/${locale}/login?gym=${encodeURIComponent(effectiveSite.gym.subdomain)}`,
  };

  const { Shell, Page } = templates[template];

  return (
    <div
      lang={effectiveSite.website.locale}
      style={brandVariables(
        effectiveSite.website.primaryColor,
        effectiveSite.website.secondaryColor
      )}
      className={`${templateFonts[template]} font-site-body antialiased`}
    >
      {isMobileEmbed && (
        <style>{`
          html, body { scrollbar-width: none; -ms-overflow-style: none; }
          html::-webkit-scrollbar, body::-webkit-scrollbar { display: none; }
        `}</style>
      )}
      <JoinGymProvider
        template={template}
        previewTemplate={template}
        gym={{
          name: effectiveSite.gym.name,
          logo: effectiveSite.gym.logo,
          locale: effectiveSite.website.locale,
          contactHref: previewHref('/contact'),
        }}
        t={t.join}
      >
        <Shell ctx={ctx} current={page === 'branch' ? 'branches' : page}>
          <Page ctx={ctx} page={page} branchId={branchId} />
        </Shell>
      </JoinGymProvider>
    </div>
  );
}
