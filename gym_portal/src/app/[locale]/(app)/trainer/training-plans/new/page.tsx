import { Suspense } from 'react';
import {
  PlanFormContent,
  TrainingPlansSkeleton,
} from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/training-plans/new'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/training-plans/new'>) {
  const { locale: raw } = await params;
  const { member } = await searchParams;
  return (
    <PlanFormContent
      locale={isLocale(raw) ? raw : defaultLocale}
      memberId={typeof member === 'string' ? member : null}
    />
  );
}
