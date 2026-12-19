'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import { resolvePortalRouteFromPathname, type PortalNavItem } from './portal-config';
import { PortalIcon } from './portal-icons';

type PortalNavigationProps = {
  locale: Locale;
  area: Area;
  items: PortalNavItem[];
  collapsed?: boolean;
  onNavigate?: () => void;
  ariaLabel?: string;
};

function PortalNavigationList({
  locale,
  area,
  items,
  activeSlug,
  collapsed = false,
  onNavigate,
  ariaLabel = 'Portal navigation',
}: PortalNavigationProps & { activeSlug: string | null }) {
  return (
    <nav
      aria-label={ariaLabel}
      className="flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const href = `/${locale}/${area}/${item.slug}`;
          const active = activeSlug !== null && activeSlug === item.slug;

          return (
            <li key={item.slug}>
              <Link
                href={href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`group focus-visible:outline-brand-400 relative flex items-center gap-3 rounded-md text-[13.5px] font-medium motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 ${
                  collapsed ? 'justify-center px-2 py-2' : 'px-3 py-1.5'
                } ${
                  active
                    ? 'bg-brand-400/15 text-brand-300'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {active && !collapsed && (
                  <span
                    aria-hidden="true"
                    className="bg-brand-400 absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-r"
                  />
                )}
                <PortalIcon
                  name={item.icon}
                  className={`size-4 shrink-0 ${
                    active ? 'text-brand-400' : 'text-zinc-500 group-hover:text-zinc-200'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {collapsed && <span className="sr-only">{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Role-specific vertical navigation list rendered inside the dark PortalSidebar.
 * Highlights the active item based on the current route (including nested detail pages).
 */
export function PortalNavigation(props: PortalNavigationProps) {
  const pathname = usePathname();
  const resolved = resolvePortalRouteFromPathname(props.area, pathname);
  const activeSlug = resolved?.activeNavSlug ?? 'dashboard';
  return <PortalNavigationList {...props} activeSlug={activeSlug} />;
}

export function PortalNavigationFallback(props: PortalNavigationProps) {
  return <PortalNavigationList {...props} activeSlug={null} />;
}
