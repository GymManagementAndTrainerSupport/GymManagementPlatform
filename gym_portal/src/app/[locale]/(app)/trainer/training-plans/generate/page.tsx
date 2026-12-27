import { Suspense } from 'react';
import { AiGeneratorContent } from '@/features/trainers/training-plans/components/ai-drafts';
import { TrainingPlansSkeleton } from '@/features/trainers/training-plans/components/training-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/training-plans/generate'>) {
  return (
    <Suspense fallback={<TrainingPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/training-plans/generate'>) {
  const { locale: raw } = await params;
  const { member, from } = await searchParams;
  return (
    <AiGeneratorContent
      locale={isLocale(raw) ? raw : defaultLocale}
      memberId={typeof member === 'string' ? member : null}
      from={from === 'new' ? 'new' : null}
    />
  );
}
