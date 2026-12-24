import { Suspense } from 'react';
import { DietPlansContent, DietPlansSkeleton } from '@/features/trainers/diet-plans/components/diet-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/diet-plans'>) {
  return (
    <Suspense fallback={<DietPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/diet-plans'>) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  return (
    <DietPlansContent
      locale={isLocale(raw) ? raw : defaultLocale}
      tab={typeof tab === 'string' ? tab : null}
    />
  );
}
