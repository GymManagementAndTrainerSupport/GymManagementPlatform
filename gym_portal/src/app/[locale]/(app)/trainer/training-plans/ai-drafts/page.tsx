import { Suspense } from 'react';
import { AiDraftsContent, TrainingPlansSkeleton } from '@/features/trainers';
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
