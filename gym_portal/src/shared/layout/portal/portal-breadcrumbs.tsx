'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { resolvePortalRouteFromConfigPathname, type PortalConfig } from './portal-config-shared';

export function PortalBreadcrumbs({ locale, config }: { locale: Locale; config: PortalConfig }) {
  const pathname = usePathname();
  const resolved = resolvePortalRouteFromConfigPathname(config, pathname);
  const currentLabel = resolved?.label ?? 'Dashboard';
  const dashboardHref = `/${locale}/${config.area}/dashboard`;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-400">
      <Link
        href={dashboardHref}
        className="focus-visible:outline-brand-400 shrink-0 rounded font-medium whitespace-nowrap hover:text-white focus-visible:outline-2 motion-safe:transition-colors"
      >
        {config.portalName}
      </Link>
      {!resolved?.isDashboard && (
        <>
          <ChevronRightIcon className="size-3.5 shrink-0 text-zinc-500" />
          <span aria-current="page" className="truncate font-semibold text-white">
            {currentLabel}
          </span>
        </>
      )}
    </nav>
  );
}

export function PortalBreadcrumbsFallback({
  locale,
  config,
}: {
  locale: Locale;
  config: PortalConfig;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-400">
      <Link
        href={`/${locale}/${config.area}/dashboard`}
        className="shrink-0 font-medium whitespace-nowrap text-zinc-400"
      >
        {config.portalName}
      </Link>
    </nav>
  );
}
