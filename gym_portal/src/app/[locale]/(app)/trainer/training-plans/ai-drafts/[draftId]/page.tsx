import { Suspense } from 'react';
import { AiDraftReviewContent, TrainingPlansSkeleton } from '@/features/trainers';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
}: PageProps<'/[locale]/trainer/training-plans/ai-drafts/[draftId]'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/training-plans/ai-drafts/[draftId]'>, 'params'>) {
  const { locale: raw, draftId } = await params;
  return <AiDraftReviewContent locale={isLocale(raw) ? raw : defaultLocale} draftId={draftId} />;
}
