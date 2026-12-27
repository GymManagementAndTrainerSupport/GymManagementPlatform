import { Suspense } from 'react';
import {
  DietPlanViewContent,
  DietPlansSkeleton,
} from '@/features/trainers/diet-plans/components/diet-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({ params }: PageProps<'/[locale]/trainer/diet-plans/[planId]'>) {
  return (
    <Suspense fallback={<DietPlansSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/diet-plans/[planId]'>, 'params'>) {
  const { locale: raw, planId } = await params;
  return <DietPlanViewContent locale={isLocale(raw) ? raw : defaultLocale} planId={planId} />;
}
