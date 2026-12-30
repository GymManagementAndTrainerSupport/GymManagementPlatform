import { Suspense } from 'react';
import { DeskInquiriesContent, DeskInquiriesSkeleton } from '@/features/desk/inquiries';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type DeskInquiriesPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default function Page({ params, searchParams }: DeskInquiriesPageProps) {
  return (
    <Suspense fallback={<DeskInquiriesSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: DeskInquiriesPageProps) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <DeskInquiriesContent locale={locale} initialTab={tab} />;
}
