import { Suspense } from 'react';
import { TrainerDashboardContent, TrainerDashboardSkeleton } from '@/features/trainers';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<TrainerDashboardSkeleton />}>
      <TrainerDashboardContent locale={locale} />
    </Suspense>
  );
}
