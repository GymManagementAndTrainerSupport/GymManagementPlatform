'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { PORTAL_CONFIGS, resolvePortalRouteFromPathname } from './portal-config';

export function PortalBreadcrumbs({ locale, area }: { locale: Locale; area: Area }) {
  const pathname = usePathname();
  const config = PORTAL_CONFIGS[area];
  const resolved = resolvePortalRouteFromPathname(area, pathname);
  const currentLabel = resolved?.label ?? 'Dashboard';
  const dashboardHref = `/${locale}/${area}/dashboard`;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500">
      <Link
        href={dashboardHref}
        className="hover:text-zinc-900 focus-visible:outline-brand-600 rounded font-medium motion-safe:transition-colors focus-visible:outline-2"
      >
        {config.portalName}
      </Link>
      {!resolved?.isDashboard && (
        <>
          <ChevronRightIcon className="size-3.5 text-zinc-400" />
          <span aria-current="page" className="truncate font-semibold text-zinc-900">
            {currentLabel}
          </span>
        </>
      )}
    </nav>
  );
}

export function PortalBreadcrumbsFallback({ locale, area }: { locale: Locale; area: Area }) {
  const config = PORTAL_CONFIGS[area];
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500">
      <Link href={`/${locale}/${area}/dashboard`} className="font-medium text-zinc-500">
        {config.portalName}
      </Link>
    </nav>
  );
}
