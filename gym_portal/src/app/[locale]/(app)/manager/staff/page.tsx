import { Suspense } from 'react';
import { ManagerStaffContent, ManagerStaffSkeleton } from '@/features/manager/staff';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerStaffPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default function Page({ params, searchParams }: ManagerStaffPageProps) {
  return (
    <Suspense fallback={<ManagerStaffSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: ManagerStaffPageProps) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerStaffContent locale={locale} initialTab={tab} />;
}
