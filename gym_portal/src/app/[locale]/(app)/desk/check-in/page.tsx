import { Suspense } from 'react';
import { DeskCheckInContent, DeskCheckInSkeleton } from '@/features/desk/check-in';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type DeskCheckInPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string; code?: string }>;
};

export default function Page({ params, searchParams }: DeskCheckInPageProps) {
  return (
    <Suspense fallback={<DeskCheckInSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: DeskCheckInPageProps) {
  const { locale: raw } = await params;
  const { tab, code } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <DeskCheckInContent locale={locale} initialTab={tab} initialCode={code} />;
}
