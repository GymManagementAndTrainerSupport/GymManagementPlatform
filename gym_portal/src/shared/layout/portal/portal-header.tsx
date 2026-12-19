'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import type { Locale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import { BellIcon, MenuIcon } from '@/shared/ui/icons';
import { PortalBreadcrumbs, PortalBreadcrumbsFallback } from './portal-breadcrumbs';
import { PORTAL_CONFIGS, resolvePortalRouteFromPathname } from './portal-config';

type PortalHeaderProps = {
  locale: Locale;
  area: Area;
  onOpenMobileMenu: () => void;
  headerUserSlot: React.ReactNode;
};

function PortalHeaderTitle({ area }: { area: Area }) {
  const pathname = usePathname();
  const resolved = resolvePortalRouteFromPathname(area, pathname);
  const pageTitle = resolved?.label ?? 'Dashboard';

  return (
    <h1 className="truncate text-lg font-bold tracking-tight text-zinc-950 sm:text-xl">
      {pageTitle}
    </h1>
  );
}

/**
 * Clean white top header inside the right content area of the portal shell.
 */
export function PortalHeader({
  locale,
  area,
  onOpenMobileMenu,
  headerUserSlot,
}: PortalHeaderProps) {
  const config = PORTAL_CONFIGS[area];

  return (
    <header className="sticky top-0 z-30 flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="focus-visible:outline-brand-600 grid size-10 shrink-0 place-items-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 lg:hidden"
        >
          <MenuIcon className="size-5" />
        </button>

        <div className="min-w-0">
          <Suspense fallback={<PortalBreadcrumbsFallback locale={locale} area={area} />}>
            <PortalBreadcrumbs locale={locale} area={area} />
          </Suspense>
          <div className="mt-0.5 flex items-center gap-2.5">
            <Suspense
              fallback={
                <span className="inline-block h-6 w-32 rounded bg-zinc-100 text-lg font-bold text-transparent">
                  {config.portalName}
                </span>
              }
            >
              <PortalHeaderTitle area={area} />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {config.notificationsSlug && (
          <Link
            href={`/${locale}/${area}/${config.notificationsSlug}`}
            aria-label="Notifications"
            title="Notifications"
            className="focus-visible:outline-brand-600 grid size-9 place-items-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2"
          >
            <BellIcon className="size-4" />
          </Link>
        )}

        {headerUserSlot}
      </div>
    </header>
  );
}
