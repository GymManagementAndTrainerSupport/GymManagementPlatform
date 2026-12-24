import { Suspense } from 'react';
import { AiDraftReviewContent } from '@/features/trainers/training-plans/components/ai-drafts';
import { TrainingPlansSkeleton } from '@/features/trainers/training-plans/components/training-plans';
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
