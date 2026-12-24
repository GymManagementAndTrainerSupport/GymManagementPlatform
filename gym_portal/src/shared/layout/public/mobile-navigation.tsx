'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { isActivePath, localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { ArrowRightIcon, CloseIcon, MenuIcon } from '@/shared/ui/icons';
import type { PublicNavItem } from './nav-items';

type MobileNavigationLabels = {
  openMenu: string;
  closeMenu: string;
  mobileMenuLabel: string;
  login: string;
  registerGym: string;
};

type MobileNavigationProps = {
  locale: Locale;
  items: PublicNavItem[];
  loginPath: string;
  registerGymPath: string;
  labels: MobileNavigationLabels;
};

const toggleClassName =
  'grid size-11 place-items-center rounded border border-white/30 text-white ' +
  'motion-safe:transition-colors hover:border-white/60 hover:bg-white/5 ' +
  'header-solid:border-zinc-300 header-solid:text-zinc-900 header-solid:hover:bg-zinc-100 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400';

// Hamburger button + dropdown panel shown below the `lg` breakpoint.
// Must be rendered inside the sticky <header>, which positions the panel.
export function MobileNavigation({
  locale,
  items,
  loginPath,
  registerGymPath,
  labels,
}: MobileNavigationProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    // Close if the viewport grows to the desktop layout while the menu is open.
    const desktop = window.matchMedia('(min-width: 64rem)');
    function onBreakpointChange() {
      if (desktop.matches) setOpen(false);
    }

    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onBreakpointChange);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('a')?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onBreakpointChange);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={toggleClassName}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? labels.closeMenu : labels.openMenu}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
      </button>

      {/* Backdrop: clicking outside the panel closes the menu. */}
      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-x-0 top-16 bottom-0 bg-black/70 motion-safe:transition-opacity motion-safe:duration-200 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />

      <div
        ref={panelRef}
        id={panelId}
        inert={!open}
        className={`absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-white/10 bg-black shadow-2xl shadow-black/60 motion-safe:transition motion-safe:duration-200 ${open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'}`}
      >
        <nav aria-label={labels.mobileMenuLabel} className="mx-auto max-w-7xl px-5 py-4 sm:px-6">
          <ul className="flex flex-col">
            {items.map((item) => {
              const active = isActivePath(pathname, locale, item.path);
              return (
                <li key={item.path}>
                  <Link
                    href={localizedPath(locale, item.path)}
                    onClick={close}
                    aria-current={active ? 'page' : undefined}
                    className={`focus-visible:outline-brand-400 flex min-h-12 items-center justify-between rounded px-3 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-0 ${active ? 'text-brand-300 bg-white/5' : 'text-white/80 hover:bg-white/5 hover:text-white'}`}
                  >
                    {item.label}
                    {active && (
                      <span aria-hidden="true" className="bg-brand-400 size-1.5 rounded-full" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
            <Link
              href={localizedPath(locale, loginPath)}
              onClick={close}
              className={buttonClassName({ variant: 'outline', size: 'lg', className: 'w-full' })}
            >
              {labels.login}
            </Link>
            <Link
              href={localizedPath(locale, registerGymPath)}
              onClick={close}
              className={buttonClassName({ variant: 'primary', size: 'lg', className: 'w-full' })}
            >
              {labels.registerGym}
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </nav>
      </div>
    </>
  );
}

// Rendered while the pathname is not yet known (Suspense fallback). Same size, not interactive.
export function MobileNavigationFallback({ openMenuLabel }: { openMenuLabel: string }) {
  return (
    <button type="button" className={toggleClassName} aria-label={openMenuLabel} disabled>
      <MenuIcon className="size-5" />
    </button>
  );
}
