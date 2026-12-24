import { Suspense } from 'react';
import { TrainerDashboardContent } from '@/features/trainers/dashboard/components/trainer-dashboard';
import { TrainerDashboardSkeleton } from '@/features/trainers/dashboard/components/trainer-dashboard-skeleton';
import {
  TrainerProfileDialog,
  TrainerProfileModalSkeleton,
} from '@/features/trainers/profile/components/trainer-profile';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';

export default async function TrainerProfilePage({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/profile'>) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <>
      <Suspense fallback={<TrainerDashboardSkeleton />}>
        <TrainerDashboardContent locale={locale} />
      </Suspense>
      <Suspense fallback={<TrainerProfileModalSkeleton />}>
        <ProfileModalContent locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProfileModalContent({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: PageProps<'/[locale]/trainer/profile'>['searchParams'];
}) {
  const { section, tab } = await searchParams;
  const resolvedSection =
    typeof section === 'string' ? section : typeof tab === 'string' ? tab : null;

  return (
    <TrainerProfileDialog
      locale={locale}
      section={resolvedSection}
      closeHref={`/${locale}/trainer/dashboard`}
    />
  );
}
