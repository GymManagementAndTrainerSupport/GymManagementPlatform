import { Suspense } from 'react';
import {
  MemberAdaptiveTrainingContent,
  MemberAdaptiveTrainingSkeleton,
} from '@/features/members/assistant/components/member-assistant';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={<MemberAdaptiveTrainingSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  return <MemberAdaptiveTrainingContent locale={isLocale(raw) ? raw : defaultLocale} />;
}
