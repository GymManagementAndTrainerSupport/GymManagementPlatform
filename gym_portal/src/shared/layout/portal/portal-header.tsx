'use client';

import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { MenuIcon } from '@/shared/ui/icons';
import { PortalBreadcrumbs, PortalBreadcrumbsFallback } from './portal-breadcrumbs';
import { resolvePortalRouteFromConfigPathname, type PortalConfig } from './portal-config-shared';

type PortalHeaderProps = {
  locale: Locale;
  config: PortalConfig;
  onOpenMobileMenu: () => void;
  notificationsSlot?: React.ReactNode;
  headerUserSlot: React.ReactNode;
};

function PortalHeaderTitle({ config }: { config: PortalConfig }) {
  const pathname = usePathname();
  const resolved = resolvePortalRouteFromConfigPathname(config, pathname);
  const pageTitle = resolved?.label ?? 'Dashboard';

  return (
    <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-xl">
      {pageTitle}
    </h1>
  );
}

/**
 * Top header inside the right content area of the portal shell.
 */
export function PortalHeader({
  locale,
  config,
  onOpenMobileMenu,
  notificationsSlot,
  headerUserSlot,
}: PortalHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black py-2.5 pr-3 pl-3.5 text-white backdrop-blur-sm sm:gap-4 sm:py-3 sm:pr-4 sm:pl-6 lg:pr-5 lg:pl-8">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="focus-visible:outline-brand-400 grid size-10 shrink-0 place-items-center rounded-md border border-white/15 text-zinc-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 lg:hidden"
        >
          <MenuIcon className="size-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:block">
            <Suspense fallback={<PortalBreadcrumbsFallback locale={locale} config={config} />}>
              <PortalBreadcrumbs locale={locale} config={config} />
            </Suspense>
          </div>
          <div className="flex items-center gap-2.5 sm:mt-0.5">
            <Suspense
              fallback={
                <span className="inline-block h-6 w-32 rounded bg-white/10 text-lg font-bold text-transparent">
                  {config.portalName}
                </span>
              }
            >
              <PortalHeaderTitle config={config} />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {notificationsSlot}

        {headerUserSlot}
      </div>
    </header>
  );
}
