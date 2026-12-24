import { connection } from 'next/server';
import { Suspense } from 'react';
import { getActivePlatformPackages, type PlatformPackage } from '@/features/platform-packages';
import { siteConfig } from '@/shared/config/site';
import type { Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { RegisterGymForm } from './register-gym-form';
import { RegisterGymModal } from './register-gym-modal';
import { RegistrationAside } from './registration-aside';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Loads the active packages (FR-PKG-02) and the ?package= preselection, then hands over to the form. */
async function RegisterGymContent({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: SearchParams;
}) {
  await connection();
  const dictionary = (await getDictionary(locale)).public;
  const raw = (await searchParams).package;
  const initialPackageId = typeof raw === 'string' ? raw : null;
  let packages: PlatformPackage[] | null;
  try {
    packages = await getActivePlatformPackages();
  } catch (error) {
    console.error('Platform packages failed to load for registration', error);
    packages = null;
  }
  return (
    <RegisterGymForm
      locale={locale}
      t={dictionary.registerGym}
      pricing={dictionary.pricing}
      packages={packages}
      initialPackageId={initialPackageId}
      defaultCity={siteConfig.serviceArea.name}
    />
  );
}

/**
 * Register Your Gym (FR-GYM-01): always a modal. Opened from a link, it sits over the current page
 * and closing goes back. Opened directly (reload, shared link), it sits over the home page and
 * closing goes to `closeHref`.
 */
export async function RegisterGymDialog({
  locale,
  searchParams,
  closeHref,
}: {
  locale: Locale;
  searchParams: SearchParams;
  closeHref?: string;
}) {
  const t = (await getDictionary(locale)).public.registerGym;
  return (
    <RegisterGymModal t={t} aside={<RegistrationAside t={t} />} closeHref={closeHref}>
      <Suspense
        fallback={
          <div
            aria-busy="true"
            className="m-5 flex-1 border border-white/10 bg-[#0d0d0d] motion-safe:animate-pulse sm:m-8"
          />
        }
      >
        <RegisterGymContent locale={locale} searchParams={searchParams} />
      </Suspense>
    </RegisterGymModal>
  );
}
