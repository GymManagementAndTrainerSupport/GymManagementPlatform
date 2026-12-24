import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GymDirectoryFallback, GymDirectoryLoader, GymOwnerCta } from '@/features/gym-directory';
import { publicRoutes } from '@/shared/config/routes';
import { siteConfig } from '@/shared/config/site';
import { defaultLocale, isLocale, locales, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function resolveLocale(params: PageProps['params']): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : defaultLocale;
}

export async function generateMetadata({ params }: Pick<PageProps, 'params'>): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { meta } = (await getDictionary(locale)).public.gyms;
  const title = `${meta.title} | ${siteConfig.name}`;
  const path = localizedPath(locale, publicRoutes.gyms);

  return {
    title,
    description: meta.description,
    // Filtered result pages all point at the plain directory page.
    alternates: {
      canonical: path,
      languages: Object.fromEntries(locales.map((l) => [l, localizedPath(l, publicRoutes.gyms)])),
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

// Explore Gyms: the platform-wide directory of active gyms (search, filters, map, comparison).
export default async function ExploreGymsPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = (await getDictionary(locale)).public.gyms;

  return (
    <>
      <Suspense fallback={<GymDirectoryFallback t={t} />}>
        <GymDirectoryLoader locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
      <GymOwnerCta locale={locale} t={t} />
    </>
  );
}
