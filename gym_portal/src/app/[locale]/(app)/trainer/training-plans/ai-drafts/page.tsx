import { Suspense } from 'react';
import { AiDraftsContent } from '@/features/trainers/training-plans/components/ai-drafts';
import { TrainingPlansSkeleton } from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({ params }: PageProps<'/[locale]/trainer/training-plans/ai-drafts'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/training-plans/ai-drafts'>, 'params'>) {
  const { locale: raw } = await params;
  return <AiDraftsContent locale={isLocale(raw) ? raw : defaultLocale} />;
}
