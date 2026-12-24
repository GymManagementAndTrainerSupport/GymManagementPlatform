import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { PublicFooter } from '@/shared/layout/public/public-footer';
import { PublicNavbar } from '@/shared/layout/public/public-navbar';
import { platformFontVariables } from '@/shared/ui/platform-fonts';

// Pages anyone can visit (no login): the platform's public website.
// Shares one navbar and footer; the role portals under (app) keep their own layouts.
export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const t = (await getDictionary(locale)).public;

  return (
    <div
      className={`${platformFontVariables} font-display flex flex-1 flex-col bg-black text-white antialiased`}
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
    </div>
  );
}
