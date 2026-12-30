import { Suspense } from 'react';
import { ManagerReportsContent, ManagerReportsSkeleton } from '@/features/manager/reports';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerReportsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default function Page({ params, searchParams }: ManagerReportsPageProps) {
  return (
    <Suspense fallback={<ManagerReportsSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: ManagerReportsPageProps) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerReportsContent locale={locale} initialTab={tab} />;
}
