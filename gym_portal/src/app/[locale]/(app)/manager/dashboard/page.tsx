import { Suspense } from 'react';
import { ManagerDashboardContent, ManagerDashboardSkeleton } from '@/features/manager/dashboard';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<ManagerDashboardSkeleton />}>
      <ManagerDashboardContent locale={locale} />
    </Suspense>
  );
}
