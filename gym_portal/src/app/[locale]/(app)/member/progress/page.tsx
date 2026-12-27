import { Suspense } from 'react';
import {
  MemberProgressContent,
  MemberProgressSkeleton,
} from '@/features/members/progress/components/member-progress';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<MemberProgressSkeleton />}>
      <MemberProgressContent locale={locale} />
    </Suspense>
  );
}
