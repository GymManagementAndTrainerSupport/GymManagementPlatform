import { Suspense } from 'react';
import { DeskLockersContent, DeskLockersSkeleton } from '@/features/desk/lockers';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<DeskLockersSkeleton />}>
      <DeskLockersContent locale={locale} />
    </Suspense>
  );
}
