import { Suspense } from 'react';
import { AiDraftEditContent } from '@/features/trainers/training-plans/components/ai-drafts';
import { TrainingPlansSkeleton } from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
}: PageProps<'/[locale]/trainer/training-plans/ai-drafts/[draftId]/edit'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/training-plans/ai-drafts/[draftId]/edit'>, 'params'>) {
  const { locale: raw, draftId } = await params;
  return <AiDraftEditContent locale={isLocale(raw) ? raw : defaultLocale} draftId={draftId} />;
}
