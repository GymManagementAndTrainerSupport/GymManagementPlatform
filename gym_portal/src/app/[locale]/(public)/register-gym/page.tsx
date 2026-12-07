import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterGymDialog } from '@/features/gym-registration';
import { publicRoutes } from '@/shared/config/routes';
import { siteConfig } from '@/shared/config/site';
import { defaultLocale, isLocale, locales, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import LandingPage from '../page';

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
  const { meta } = (await getDictionary(locale)).public.registerGym;
  const title = `${meta.title} | ${siteConfig.name}`;
  const path = localizedPath(locale, publicRoutes.registerGym);
  return {
    title,
    description: meta.description,
    alternates: {
      canonical: path,
      languages: Object.fromEntries(
        locales.map((l) => [l, localizedPath(l, publicRoutes.registerGym)])
      ),
    },
  };
}

// /register-gym opened directly (reload, shared link): there is no registration page, only the
// modal. It opens over the home page, and closing it goes to the home page. Links from the site
// are intercepted by @modal/(.)register-gym instead and open the modal over the current page.
export default async function RegisterGymRoute({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  return (
    <>
      <LandingPage params={params} />
      <Suspense fallback={null}>
        <RegisterGymDialog
          locale={locale}
          searchParams={searchParams}
          closeHref={localizedPath(locale, publicRoutes.home)}
        />
      </Suspense>
    </>
  );
}
