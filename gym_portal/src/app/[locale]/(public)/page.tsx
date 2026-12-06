import type { Metadata } from 'next';
import {
  FinalCTA,
  GymDiscoverySection,
  GymOwnersSection,
  HeroSection,
  HowItWorksSection,
  ImageStrip,
  PlatformFeatures,
  PlatformIntroduction,
  PricingPreview,
  TrainerMemberSection,
} from '@/features/landing';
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
  const { meta } = (await getDictionary(locale)).public.home;
  const title = `${siteConfig.name} | ${meta.title}`;

  // The social image comes from opengraph-image.jpg next to this file.
  return {
    title,
    description: meta.description,
    alternates: {
      canonical: localizedPath(locale, '/'),
      languages: Object.fromEntries(locales.map((l) => [l, localizedPath(l, '/')])),
    },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      title,
      description: meta.description,
      locale,
      url: localizedPath(locale, '/'),
    },
    twitter: { card: 'summary_large_image', title, description: meta.description },
  };
}

// Public home page of the whole platform (not of any single gym).
export default async function LandingPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = (await getDictionary(locale)).public;
  const home = t.home;

  return (
    <>
      <HeroSection locale={locale} t={home.hero} />
      <PlatformIntroduction locale={locale} t={home.intro} />
      <GymDiscoverySection locale={locale} t={home.discovery} />
      <HowItWorksSection locale={locale} t={home.howItWorks} />
      <ImageStrip locale={locale} t={home.imageStrip} />
      <PlatformFeatures t={home.features} />
      <GymOwnersSection locale={locale} t={home.owners} />
      <TrainerMemberSection locale={locale} t={home.trainerMember} />
      <PricingPreview locale={locale} t={home.pricing} />
      <FinalCTA locale={locale} t={home.finalCta} />
    </>
  );
}
