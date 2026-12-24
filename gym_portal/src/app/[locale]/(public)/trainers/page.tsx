import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TrainerDirectoryFallback, TrainerDirectoryLoader } from '@/features/trainer-directory';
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
  const { meta } = (await getDictionary(locale)).public.trainers;
  const title = `${meta.title} | ${siteConfig.name}`;
  const path = localizedPath(locale, publicRoutes.trainers);
  return {
    title,
    description: meta.description,
    // Filtered result pages all point at the plain directory page.
    alternates: {
      canonical: path,
      languages: Object.fromEntries(
        locales.map((l) => [l, localizedPath(l, publicRoutes.trainers)])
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

// Explore Trainers: published trainers of active gyms across the platform (FR-DIR-08).
export default async function ExploreTrainersPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = (await getDictionary(locale)).public.trainers;
  return (
    <Suspense fallback={<TrainerDirectoryFallback t={t} />}>
      <TrainerDirectoryLoader locale={locale} t={t} searchParams={searchParams} />
    </Suspense>
  );
}
