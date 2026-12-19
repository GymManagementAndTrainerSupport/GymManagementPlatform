'use client';

import Link from 'next/link';
import { Suspense, useEffect, useRef } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { siteConfig } from '@/shared/config/site';
import type { Area } from '@/shared/lib/rbac';
import { CloseIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from '@/shared/ui/icons';
import { PORTAL_CONFIGS } from './portal-config';
import { PortalNavigation, PortalNavigationFallback } from './portal-navigation';

type PortalSidebarProps = {
  locale: Locale;
  area: Area;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userSlot: React.ReactNode;
  collapsedUserSlot: React.ReactNode;
};

/**
 * Dark vertical sidebar for authenticated portals.
 * Renders as a collapsible full-height rail on desktop (`lg+`) and a slide-over drawer on mobile.
 */
export function PortalSidebar({
  locale,
  area,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userSlot,
  collapsedUserSlot,
}: PortalSidebarProps) {
  const config = PORTAL_CONFIGS[area];
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseMobile();
    }
    const desktop = window.matchMedia('(min-width: 64rem)');
    function onBreakpointChange() {
      if (desktop.matches) onCloseMobile();
    }

    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onBreakpointChange);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector<HTMLElement>('button, a')?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onBreakpointChange);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen, onCloseMobile]);

  const brandBlock = (isCollapsed: boolean) => (
    <div
      className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
        isCollapsed ? 'justify-center px-2' : 'justify-between gap-3 px-4'
      }`}
    >
      {!isCollapsed && (
        <Link
          href={`/${locale}/${area}/dashboard`}
          onClick={mobileOpen ? onCloseMobile : undefined}
          className="focus-visible:outline-brand-400 min-w-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span className="block truncate text-base font-black tracking-tight text-white">
            {siteConfig.name}
          </span>
          <span className="text-brand-400 mt-0.5 block truncate text-[11px] font-bold tracking-[0.12em] uppercase">
            {config.portalName}
          </span>
        </Link>
      )}

      {isCollapsed && (
        <Link
          href={`/${locale}/${area}/dashboard`}
          title={config.portalName}
          aria-label={config.portalName}
          className="bg-brand-400/15 text-brand-300 border-brand-400/30 grid size-9 place-items-center rounded-md border text-xs font-black tracking-wider uppercase"
        >
          {config.roleLabel.slice(0, 2)}
        </Link>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label={`${config.portalName} sidebar`}
        className={`hidden shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 text-white [color-scheme:dark] motion-safe:transition-[width] motion-safe:duration-200 lg:sticky lg:top-0 lg:flex lg:h-dvh ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {brandBlock(collapsed)}

        <Suspense
          fallback={<PortalNavigationFallback locale={locale} area={area} items={config.nav} collapsed={collapsed} />}
        >
          <PortalNavigation locale={locale} area={area} items={config.nav} collapsed={collapsed} />
        </Suspense>

        <div
          className={`border-t border-white/10 ${
            collapsed
              ? 'flex flex-col items-center gap-2 px-2 py-3'
              : 'flex items-center gap-1 px-2.5 py-2.5'
          }`}
        >
          <div className={collapsed ? '' : 'min-w-0 flex-1'}>
            {collapsed ? collapsedUserSlot : userSlot}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded-md text-zinc-400 motion-safe:transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            {collapsed ? (
              <PanelLeftOpenIcon className="size-4" />
            ) : (
              <PanelLeftCloseIcon className="size-4" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-[1px] motion-safe:transition-opacity motion-safe:duration-200 lg:hidden ${
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Mobile drawer */}
      <aside
        ref={drawerRef}
        inert={!mobileOpen}
        aria-label={`${config.portalName} mobile navigation`}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-zinc-800 bg-zinc-950 text-white shadow-2xl [color-scheme:dark] motion-safe:transition-transform motion-safe:duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4">
          <Link
            href={`/${locale}/${area}/dashboard`}
            onClick={onCloseMobile}
            className="min-w-0"
          >
            <span className="block truncate text-base font-black tracking-tight text-white">
              {siteConfig.name}
            </span>
            <span className="text-brand-400 mt-0.5 block truncate text-[11px] font-bold tracking-[0.12em] uppercase">
              {config.portalName}
            </span>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="focus-visible:outline-brand-400 grid size-9 place-items-center rounded border border-white/15 text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <Suspense
          fallback={
            <PortalNavigationFallback
              locale={locale}
              area={area}
              items={config.nav}
              onNavigate={onCloseMobile}
            />
          }
        >
          <PortalNavigation
            locale={locale}
            area={area}
            items={config.nav}
            onNavigate={onCloseMobile}
          />
        </Suspense>

        <div className="border-t border-white/10 px-2.5 py-2.5">{userSlot}</div>
      </aside>
    </>
  );
}
