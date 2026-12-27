import { Suspense } from 'react';
import {
  PlanViewContent,
  TrainingPlansSkeleton,
} from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({ params }: PageProps<'/[locale]/trainer/training-plans/[planId]'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/training-plans/[planId]'>, 'params'>) {
  const { locale: raw, planId } = await params;
  return <PlanViewContent locale={isLocale(raw) ? raw : defaultLocale} planId={planId} />;
}
