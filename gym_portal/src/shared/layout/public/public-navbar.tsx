import Link from 'next/link';
import { Suspense } from 'react';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { BrandLogo } from './brand-logo';
import { MobileNavigation, MobileNavigationFallback } from './mobile-navigation';
import { getPublicNavItems } from './nav-items';
import { PublicHeaderFrame } from './public-header-frame';
import { PublicNavLinks, PublicNavLinksFallback } from './public-nav-links';

// Header height. Full-bleed heroes pull themselves up by the same amount (-mt-16 lg:-mt-20).
const PUBLIC_HEADER_HEIGHT = 'h-16 lg:h-20';

// Sticky top bar for every public page. Not used by the role portals (owner, trainer, member…).
// Transparent over the page at the top, white once scrolled, black while the mobile menu is open.
// The parts that read the current URL are client islands wrapped in Suspense, because public
// routes like /gyms/[slug] are not known at build time.
export function PublicNavbar({ locale, t }: { locale: Locale; t: PublicDictionary['nav'] }) {
  const items = getPublicNavItems(t);

  return (
    <PublicHeaderFrame>
      {/* Background on its own layer (not on <header>) so the mobile menu's fixed backdrop
          isn't trapped inside the header box. */}
      <div
        aria-hidden="true"
        className="header-open:bg-black header-solid:bg-white header-solid:shadow-[0_1px_0_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.25)] absolute inset-0 -z-10 bg-transparent motion-safe:transition-[background-color,box-shadow] motion-safe:duration-300"
      />

      <Container className={`flex items-center gap-6 ${PUBLIC_HEADER_HEIGHT}`}>
        <div className="flex flex-1 basis-0 items-center">
          <BrandLogo href={localizedPath(locale, publicRoutes.home)} homeLabel={t.brandHomeLabel} />
        </div>

        <nav aria-label={t.mainLabel} className="hidden lg:block">
          <Suspense fallback={<PublicNavLinksFallback locale={locale} items={items} />}>
            <PublicNavLinks locale={locale} items={items} />
          </Suspense>
        </nav>

        <div className="flex flex-1 basis-0 items-center justify-end gap-2">
          <div className="hidden items-center gap-5 lg:flex">
            <Link
              href={localizedPath(locale, publicRoutes.login)}
              className="header-solid:text-zinc-700 header-solid:hover:text-zinc-950 focus-visible:outline-brand-400 rounded text-[17px] text-white/85 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 motion-safe:transition-colors"
            >
              {t.login}
            </Link>
            <Link
              href={localizedPath(locale, publicRoutes.registerGym)}
              className={buttonClassName({
                variant: 'brandOutline',
                size: 'sm',
                className:
                  'header-solid:border-brand-600 header-solid:text-brand-700 header-solid:hover:bg-brand-600 header-solid:hover:text-white',
              })}
            >
              {t.registerGym}
            </Link>
          </div>

          <div className="lg:hidden">
            <Suspense fallback={<MobileNavigationFallback openMenuLabel={t.openMenu} />}>
              <MobileNavigation
                locale={locale}
                items={items}
                loginPath={publicRoutes.login}
                registerGymPath={publicRoutes.registerGym}
                labels={{
                  openMenu: t.openMenu,
                  closeMenu: t.closeMenu,
                  mobileMenuLabel: t.mobileMenuLabel,
                  login: t.login,
                  registerGym: t.registerGym,
                }}
              />
            </Suspense>
          </div>
        </div>
      </Container>
    </PublicHeaderFrame>
  );
}
