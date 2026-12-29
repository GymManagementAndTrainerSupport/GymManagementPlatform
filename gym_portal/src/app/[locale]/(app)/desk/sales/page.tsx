import { Suspense } from 'react';
import { DeskSalesContent, DeskSalesSkeleton } from '@/features/desk/sales';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mode?: string; memberCode?: string; status?: string }>;
}) {
  const { locale: raw } = await params;
  const { mode, memberCode, status } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<DeskSalesSkeleton />}>
      <DeskSalesContent
        locale={locale}
        initialMode={mode}
        initialMemberCode={memberCode}
        initialStatus={status}
      />
    </Suspense>
  );
}
