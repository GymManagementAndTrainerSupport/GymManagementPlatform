import { Suspense } from 'react';
import {
  MemberTrainingContent,
  MemberTrainingSkeleton,
} from '@/features/members/training/components/member-training';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<MemberTrainingSkeleton />}>
      <MemberTrainingContent locale={locale} />
    </Suspense>
  );
}
