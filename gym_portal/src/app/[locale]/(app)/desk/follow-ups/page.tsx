import { Suspense } from 'react';
import { DeskInquiriesContent, DeskInquiriesSkeleton } from '@/features/desk/inquiries';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<DeskInquiriesSkeleton />}>
      <DeskInquiriesContent locale={locale} initialTab={tab} />
    </Suspense>
  );
}
