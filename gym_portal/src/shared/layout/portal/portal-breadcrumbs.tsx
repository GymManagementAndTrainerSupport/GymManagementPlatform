'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon } from '@/shared/ui/icons';
import {
  resolvePortalRouteFromConfigPathname,
  type PortalConfig,
} from './portal-config-shared';

export function PortalBreadcrumbs({
  locale,
  config,
}: {
  locale: Locale;
  config: PortalConfig;
}) {
  const pathname = usePathname();
  const resolved = resolvePortalRouteFromConfigPathname(config, pathname);
  const currentLabel = resolved?.label ?? 'Dashboard';
  const dashboardHref = `/${locale}/${config.area}/dashboard`;

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-zinc-500 group-data-[header-theme=dark]/header:text-zinc-400"
    >
      <Link
        href={dashboardHref}
        className="focus-visible:outline-brand-600 rounded font-medium motion-safe:transition-colors hover:text-zinc-900 focus-visible:outline-2 group-data-[header-theme=dark]/header:hover:text-white"
      >
        {config.portalName}
      </Link>
      {!resolved?.isDashboard && (
        <>
          <ChevronRightIcon className="size-3.5 text-zinc-400" />
          <span
            aria-current="page"
            className="truncate font-semibold text-zinc-900 group-data-[header-theme=dark]/header:text-white"
          >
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
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-zinc-500 group-data-[header-theme=dark]/header:text-zinc-400"
    >
      <Link
        href={`/${locale}/${config.area}/dashboard`}
        className="font-medium text-zinc-500 group-data-[header-theme=dark]/header:text-zinc-400"
      >
        {config.portalName}
      </Link>
    </nav>
  );
}
