import { Suspense } from 'react';
import { DeskSalesContent, DeskSalesSkeleton } from '@/features/desk/sales';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type DeskSalesPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mode?: string; memberCode?: string; status?: string }>;
};

export default function Page({ params, searchParams }: DeskSalesPageProps) {
  return (
    <Suspense fallback={<DeskSalesSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: DeskSalesPageProps) {
  const { locale: raw } = await params;
  const { mode, memberCode, status } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <DeskSalesContent
      locale={locale}
      initialMode={mode}
      initialMemberCode={memberCode}
      initialStatus={status}
    />
  );
}
