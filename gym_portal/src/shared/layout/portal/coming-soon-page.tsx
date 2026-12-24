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

const LazyPortalTabs = dynamic(
  () => import('./portal-tabs').then((mod) => mod.PortalTabs),
  {
    loading: () => (
      <div className="h-96 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
    ),
  }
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
 * Follows the platform's design language without fake data or non-functional controls.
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
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-10"
    >
      <div className="mx-auto max-w-xl py-4 text-center sm:py-8">
        <div className="border-brand-500/25 bg-brand-400/15 text-brand-700 mx-auto grid size-14 place-items-center rounded-xl border">
          {icon ? <PortalIcon name={icon} className="size-7" /> : <ClockIcon className="size-7" />}
        </div>

        <p className="text-brand-700 mt-5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-bold tracking-[0.12em] uppercase">
          {portalName} · Coming Soon
        </p>

        <h2
          id="coming-soon-heading"
          className="mt-4 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl"
        >
          {featureName}
        </h2>

        <p className="mt-2 text-sm font-semibold tracking-wider text-zinc-500 uppercase">
          Coming Soon
        </p>

        <p className="mt-3 text-[15px] leading-relaxed text-zinc-600">{message}</p>

        {sections && sections.length > 0 && (
          <div className="mt-7 rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 text-left">
            <p className="text-xs font-bold tracking-[0.1em] text-zinc-500 uppercase">
              Planned Sections
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {sections.map((section) => (
                <li
                  key={section}
                  className="flex items-center gap-2 rounded-md border border-zinc-200/80 bg-white px-3 py-2 text-xs font-medium text-zinc-700"
                >
                  <span aria-hidden="true" className="bg-brand-500 size-1.5 shrink-0 rounded-full" />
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
                className={buttonClassName({
                  variant: 'brandOutline',
                  size: 'md',
                  className: '!border-brand-600 !text-brand-700 hover:!bg-brand-600 hover:!text-white',
                })}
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
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />}
      >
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
      fallback={<div className="h-80 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />}
    >
      <AsyncPortalRoutePlaceholder area={area} params={params} fallbackSlug={fallbackSlug} />
    </Suspense>
  );
}
