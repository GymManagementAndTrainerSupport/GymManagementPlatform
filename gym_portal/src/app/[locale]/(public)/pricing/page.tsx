import type { Metadata } from 'next';
import { PricingHero, PricingSection } from '@/features/platform-packages';
import { publicRoutes } from '@/shared/config/routes';
import { siteConfig } from '@/shared/config/site';
import { defaultLocale, isLocale, locales, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';

type PageProps = { params: Promise<{ locale: string }> };

async function resolveLocale(params: PageProps['params']): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : defaultLocale;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { meta } = (await getDictionary(locale)).public.pricing;
  const title = `${meta.title} | ${siteConfig.name}`;
  const path = localizedPath(locale, publicRoutes.pricing);
  return {
    title,
    description: meta.description,
    // Branch-filtered views all point at the plain pricing page.
    alternates: {
      canonical: path,
      languages: Object.fromEntries(
        locales.map((l) => [l, localizedPath(l, publicRoutes.pricing)])
      ),
    },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      title,
      description: meta.description,
      locale,
      url: path,
    },
  };
}

// Platform pricing: active subscription packages for gym businesses (FR-PKG-02, FR-PKG-11).
export default async function PricingPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = (await getDictionary(locale)).public.pricing;
  return (
    <>
      <PricingHero t={t} />
      <PricingSection locale={locale} t={t} />
    </>
  );
}
