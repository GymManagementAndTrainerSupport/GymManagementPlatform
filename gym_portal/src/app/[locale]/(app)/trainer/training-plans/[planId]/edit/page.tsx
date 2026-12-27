import { Suspense } from 'react';
import {
  PlanFormContent,
  TrainingPlansSkeleton,
} from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
}: PageProps<'/[locale]/trainer/training-plans/[planId]/edit'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/training-plans/[planId]/edit'>, 'params'>) {
  const { locale: raw, planId } = await params;
  return <PlanFormContent locale={isLocale(raw) ? raw : defaultLocale} planId={planId} />;
}
