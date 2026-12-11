'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/shared/i18n/config';
import { isActivePath, localizedPath } from '@/shared/i18n/localized-path';
import type { PublicNavItem } from './nav-items';

const linkBase =
  'relative inline-flex h-10 items-center rounded px-1 text-[17px] font-normal ' +
  'motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400';

// Over the page (transparent bar): white text and a white underline.
// On the white bar (header-solid): dark text, green active state.
const activeClass = 'text-white header-solid:text-brand-700';
const idleClass =
  'text-white/80 hover:text-white header-solid:text-zinc-700 header-solid:hover:text-zinc-950';

// Desktop links. `activePathname` is null in the Suspense fallback (no active highlight yet).
function NavLinkList({
  locale,
  items,
  activePathname,
}: {
  locale: Locale;
  items: PublicNavItem[];
  activePathname: string | null;
}) {
  return (
    <ul className="flex items-center gap-7 xl:gap-10">
      {items.map((item) => {
        const active = activePathname !== null && isActivePath(activePathname, locale, item.path);
        return (
          <li key={item.path}>
            <Link
              href={localizedPath(locale, item.path)}
              aria-current={active ? 'page' : undefined}
              className={`${linkBase} ${active ? activeClass : idleClass}`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`header-solid:bg-brand-500 absolute inset-x-1 -bottom-0.5 h-0.5 bg-white motion-safe:transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function PublicNavLinks({ locale, items }: { locale: Locale; items: PublicNavItem[] }) {
  const pathname = usePathname();
  return <NavLinkList locale={locale} items={items} activePathname={pathname} />;
}

export function PublicNavLinksFallback({
  locale,
  items,
}: {
  locale: Locale;
  items: PublicNavItem[];
}) {
  return <NavLinkList locale={locale} items={items} activePathname={null} />;
}
