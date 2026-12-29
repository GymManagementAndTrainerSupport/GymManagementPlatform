import { Suspense } from 'react';
import { DeskCheckInContent, DeskCheckInSkeleton } from '@/features/desk/check-in';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string; code?: string }>;
}) {
  const { locale: raw } = await params;
  const { tab, code } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<DeskCheckInSkeleton />}>
      <DeskCheckInContent locale={locale} initialTab={tab} initialCode={code} />
    </Suspense>
  );
}
