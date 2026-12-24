import { Suspense } from 'react';
import { DietPlanFormContent, DietPlansSkeleton } from '@/features/trainers/diet-plans/components/diet-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/diet-plans/new'>) {
  return (
    <Suspense fallback={<DietPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/diet-plans/new'>) {
  const { locale: raw } = await params;
  const { member } = await searchParams;
  return (
    <DietPlanFormContent
      locale={isLocale(raw) ? raw : defaultLocale}
      memberId={typeof member === 'string' ? member : null}
    />
  );
}
