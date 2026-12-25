import dynamic from 'next/dynamic';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import { buttonClassName } from '@/shared/ui/button';
import { ArrowRightIcon, ClockIcon } from '@/shared/ui/icons';
import { loadPortalConfig } from './load-portal-config';
import { resolvePortalRouteFromConfig } from './portal-config-shared';
import { PortalIcon, type PortalIconName } from './portal-icons';

const placeholderSkeleton = (
  <div className="h-96 animate-pulse border border-white/15 bg-white/10 backdrop-blur-md" />
);

const LazyPortalTabs = dynamic(
  () => import('./portal-tabs').then((mod) => mod.PortalTabs),
  { loading: () => placeholderSkeleton }
);

type ComingSoonPageProps = {
  featureName: string;
  description?: string;
  portalName: string;
  dashboardHref: string;
  icon?: PortalIconName;
  isDashboard?: boolean;
  sections?: string[];
  extraAction?: { href: string; label: string };
};

/**
 * Reusable Coming Soon view for unfinished portal pages.
 * Follows the shared dark glassmorphic portal aesthetic without fake data or non-functional controls.
 */
export function ComingSoonPage({
  featureName,
  description,
  portalName,
  dashboardHref,
  icon,
  isDashboard = false,
  sections,
  extraAction,
}: ComingSoonPageProps) {
  const message =
    description ??
    `We're preparing ${featureName} for your ${portalName} experience. This feature will be available soon.`;

  return (
    <section
      aria-labelledby="coming-soon-heading"
      className="border border-white/20 bg-white/10 p-6 text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/15 ring-inset backdrop-blur-md sm:p-10"
    >
      <div className="mx-auto max-w-xl py-4 text-center sm:py-8">
        <div className="border-brand-400/30 bg-brand-400/15 text-brand-300 mx-auto grid size-14 place-items-center border">
          {icon ? <PortalIcon name={icon} className="size-7" /> : <ClockIcon className="size-7" />}
        </div>

        <p className="text-brand-400 mt-5 inline-flex items-center gap-1.5 border border-white/15 bg-black/45 px-3 py-1 text-xs font-bold tracking-[0.12em] uppercase">
          {portalName} · Coming Soon
        </p>

        <h2
          id="coming-soon-heading"
          className="font-heading mt-4 text-2xl font-semibold tracking-[0.02em] text-white uppercase sm:text-3xl"
        >
          {featureName}
        </h2>

        <p className="mt-2 text-xs font-semibold tracking-[0.12em] text-white/60 uppercase">
          Coming Soon
        </p>

        <p className="mt-3 text-[15px] leading-relaxed text-white/80">{message}</p>

        {sections && sections.length > 0 && (
          <div className="mt-7 border border-white/15 bg-black/40 p-4 text-left">
            <p className="text-xs font-bold tracking-[0.1em] text-white/60 uppercase">
              Planned Sections
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {sections.map((section) => (
                <li
                  key={section}
                  className="flex items-center gap-2 border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white/90"
                >
                  <span aria-hidden="true" className="bg-brand-400 size-1.5 shrink-0 rounded-full" />
                  <span>{section}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(!isDashboard || extraAction) && (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {extraAction && (
              <Link
                href={extraAction.href}
                className={buttonClassName({ variant: 'brandOutline', size: 'md' })}
              >
                <span>{extraAction.label}</span>
                <ArrowRightIcon className="size-4" />
              </Link>
            )}
            {!isDashboard && (
              <Link
                href={dashboardHref}
                className={buttonClassName({ variant: 'primary', size: 'md' })}
              >
                <span>Return to Dashboard</span>
                <ArrowRightIcon className="size-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Resolves a portal route slug from the portal's config and renders either lazy-loaded tabbed sections or `ComingSoonPage` (or 404).
 */
export async function PortalFeaturePlaceholder({
  area,
  locale,
  slug,
}: {
  area: Area;
  locale: Locale;
  slug: string;
}) {
  const config = await loadPortalConfig(area);
  const route = resolvePortalRouteFromConfig(config, slug);
  if (!route) notFound();

  const dashboardHref = `/${locale}/${area}/dashboard`;

  if (route.tabs && route.tabs.length > 0) {
    return (
      <Suspense fallback={placeholderSkeleton}>
        <LazyPortalTabs
          portalName={config.portalName}
          pageTitle={route.label}
          pageDescription={route.description}
          tabs={route.tabs}
          defaultTab={route.defaultTab}
          dashboardHref={dashboardHref}
          isDashboard={route.isDashboard}
        />
      </Suspense>
    );
  }

  const extraAction =
    area === 'member' && route.isDashboard
      ? { href: `/${locale}/member/attendance`, label: 'View Attendance History' }
      : undefined;

  return (
    <ComingSoonPage
      featureName={route.label}
      description={route.description}
      portalName={config.portalName}
      dashboardHref={dashboardHref}
      icon={route.icon}
      isDashboard={route.isDashboard}
      sections={route.sections}
      extraAction={extraAction}
    />
  );
}

async function AsyncPortalRoutePlaceholder({
  area,
  params,
  fallbackSlug = 'dashboard',
}: {
  area: Area;
  params: Promise<{ locale: string; slug?: string[] }>;
  fallbackSlug?: string;
}) {
  const { locale: raw, slug } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const resolvedSlug = slug && slug.length > 0 ? slug.join('/') : fallbackSlug;
  return <PortalFeaturePlaceholder area={area} locale={locale} slug={resolvedSlug} />;
}

/**
 * Suspense-wrapped dynamic route placeholder compatible with Next.js Cache Components.
 */
export function PortalRoutePlaceholder({
  area,
  params,
  fallbackSlug = 'dashboard',
}: {
  area: Area;
  params: Promise<{ locale: string; slug?: string[] }>;
  fallbackSlug?: string;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-80 animate-pulse border border-white/15 bg-white/10 backdrop-blur-md" />
      }
    >
      <AsyncPortalRoutePlaceholder area={area} params={params} fallbackSlug={fallbackSlug} />
    </Suspense>
  );
}
