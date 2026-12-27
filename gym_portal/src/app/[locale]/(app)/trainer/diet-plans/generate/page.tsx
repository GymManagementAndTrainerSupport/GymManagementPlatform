import { Suspense } from 'react';
import {
  AiDietGeneratorContent,
  DietPlansSkeleton,
} from '@/features/trainers/diet-plans/components/diet-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/diet-plans/generate'>) {
  return (
    <Suspense fallback={<DietPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/diet-plans/generate'>) {
  const { locale: raw } = await params;
  const { member } = await searchParams;
  return (
    <AiDietGeneratorContent
      locale={isLocale(raw) ? raw : defaultLocale}
      memberId={typeof member === 'string' ? member : null}
    />
  );
}
