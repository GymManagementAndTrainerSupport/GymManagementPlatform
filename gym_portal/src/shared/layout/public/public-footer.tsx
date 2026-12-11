import Link from 'next/link';
import { cacheLife } from 'next/cache';
import { publicRoutes } from '@/shared/config/routes';
import { siteConfig } from '@/shared/config/site';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon } from '@/shared/ui/icons';
import { BrandLogo } from './brand-logo';

// Cached so the prerendered footer can show the current year (cacheComponents forbids a bare new Date()).
async function getCopyrightYear() {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

type FooterColumn = { title: string; links: { path: string; label: string }[] };

// The brand name drawn across the full footer width. `textLength` stretches any name to fit the
// viewBox exactly, so it never overflows. The font size is tuned for the current placeholder
// name: if the brand name changes, adjust it so the letters are not visibly squashed or stretched.
function Wordmark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 1000 136" className="block h-auto w-full" aria-hidden="true">
      <text
        x="0"
        y="134"
        textLength="1000"
        lengthAdjust="spacingAndGlyphs"
        fontSize="162"
        className={`font-heading font-semibold uppercase ${className}`}
      >
        {siteConfig.name}
      </text>
    </svg>
  );
}

// Footer for every public page. Only links to real internal routes; no social links until
// real URLs exist, and no legal links until those pages exist.
export async function PublicFooter({
  locale,
  t,
  nav,
}: {
  locale: Locale;
  t: PublicDictionary['footer'];
  nav: PublicDictionary['nav'];
}) {
  const year = await getCopyrightYear();

  const columns: FooterColumn[] = [
    {
      title: t.explore,
      links: [
        { path: publicRoutes.home, label: nav.home },
        { path: publicRoutes.gyms, label: nav.gyms },
        { path: publicRoutes.trainers, label: nav.trainers },
      ],
    },
    {
      title: t.forBusinesses,
      links: [
        { path: publicRoutes.registerGym, label: nav.registerGym },
        { path: publicRoutes.pricing, label: t.platformPricing },
      ],
    },
    {
      title: t.account,
      links: [{ path: publicRoutes.login, label: nav.login }],
    },
  ];

  return (
    <footer className="overflow-clip border-t border-white/10 bg-[#0e0e0e]">
      <Container className="pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <BrandLogo
              href={localizedPath(locale, publicRoutes.home)}
              homeLabel={nav.brandHomeLabel}
            />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/55">
              {t.description}
            </p>
          </div>

          <nav
            aria-label={t.label}
            className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-7"
          >
            {columns.map((column) => (
              <div key={column.title}>
                <h2 className="text-brand-400 text-xs font-bold tracking-[0.16em] uppercase">
                  {column.title}
                </h2>
                <ul className="mt-4 space-y-1">
                  {column.links.map((link) => (
                    <li key={link.path}>
                      {/* A green square slides in before the label on hover or focus. */}
                      <Link
                        href={localizedPath(locale, link.path)}
                        className="group focus-visible:outline-brand-400 inline-flex min-h-10 items-center text-[15px] text-white/70 hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
                      >
                        <span
                          aria-hidden="true"
                          className="bg-brand-400 mr-0 h-1.5 w-0 shrink-0 group-hover:mr-2.5 group-hover:w-1.5 group-focus-visible:mr-2.5 group-focus-visible:w-1.5 motion-safe:transition-[width,margin] motion-safe:duration-200"
                        />
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex items-center justify-between gap-6 border-t border-white/10 py-6">
          <p className="text-sm text-white/45">
            © {year} {siteConfig.name}. {t.rights}
          </p>
          <a
            href="#top"
            className="group hover:border-brand-400 hover:text-brand-400 focus-visible:outline-brand-400 inline-flex min-h-11 shrink-0 items-center gap-3 text-xs font-bold tracking-[0.14em] text-white/70 uppercase focus-visible:outline-2 focus-visible:outline-offset-4 motion-safe:transition-colors"
          >
            <span className="max-sm:sr-only">{t.backToTop}</span>
            <span className="group-hover:border-brand-400 grid size-10 place-items-center border border-white/25 motion-safe:transition-colors">
              <ArrowRightIcon className="size-4 -rotate-90 group-hover:-translate-y-0.5 motion-safe:transition-transform" />
            </span>
          </a>
        </div>

        {/* Outlined wordmark; a green copy is wiped in from the left as the footer scrolls into
            view (`animate-wordmark-wipe`). Without support it is simply green. */}
        <div className="pt-2 pb-8 sm:pb-10">
          <div className="relative mx-auto select-none sm:w-[85%] lg:w-[70%]">
            <Wordmark className="fill-transparent stroke-white/15 [stroke-width:1px] [vector-effect:non-scaling-stroke]" />
            <div className="scroll-driven:animate-wordmark-wipe scroll-driven:[animation-timeline:view()] scroll-driven:[animation-range:entry_0%_entry_90%] absolute inset-0">
              <Wordmark className="fill-brand-400" />
            </div>
          </div>
        </div>
      </Container>
    </footer>
  );
}
