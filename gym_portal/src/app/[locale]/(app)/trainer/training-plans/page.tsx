import { Suspense } from 'react';
import {
  TrainingPlansContent,
  TrainingPlansSkeleton,
} from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/training-plans'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<'/[locale]/trainer/training-plans'>) {
  const { locale: raw } = await params;
  const { tab, draftId } = await searchParams;
  return (
    <TrainingPlansContent
      locale={isLocale(raw) ? raw : defaultLocale}
      tab={typeof tab === 'string' ? tab : null}
      draftId={typeof draftId === 'string' ? draftId : null}
    />
  );
}
