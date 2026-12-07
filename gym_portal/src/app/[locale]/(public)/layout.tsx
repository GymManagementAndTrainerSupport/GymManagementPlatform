import { Mulish, Oswald } from 'next/font/google';
import { Suspense } from 'react';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { PublicFooter } from '@/shared/layout/public/public-footer';
import { PublicNavbar } from '@/shared/layout/public/public-navbar';

const mulish = Mulish({ variable: '--font-mulish', subsets: ['latin'], display: 'swap' });
// Condensed face for uppercase section titles and card titles.
const oswald = Oswald({ variable: '--font-oswald', subsets: ['latin'], display: 'swap' });

// Pages anyone can visit (no login): the platform's public website.
// Shares one navbar and footer; the role portals under (app) keep their own layouts.
export default async function PublicLayout({
  children,
  modal,
  params,
}: {
  children: React.ReactNode;
  /** Modal routes over the current page (e.g. Register Your Gym), see @modal. */
  modal: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const t = (await getDictionary(locale)).public;

  return (
    <div
      className={`${mulish.variable} ${oswald.variable} font-display flex flex-1 flex-col bg-black text-white antialiased`}
    >
      <a
        href="#main-content"
        className="bg-brand-400 sr-only z-[60] rounded-lg px-4 py-2 text-sm font-bold text-black focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.skipToContent}
      </a>
      <PublicNavbar locale={locale} t={t.nav} />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
        {children}
      </main>
      <PublicFooter locale={locale} t={t.footer} nav={t.nav} />
      {/* Modal routes load their own data; the boundary keeps them from holding up any page. */}
      <Suspense fallback={null}>{modal}</Suspense>
    </div>
  );
}
