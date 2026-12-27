import { Suspense } from 'react';
import {
  TrainerMembersContent,
  TrainerMembersSkeleton,
} from '@/features/trainers/members/components/trainer-members';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<TrainerMembersSkeleton />}>
      <TrainerMembersContent locale={locale} />
    </Suspense>
  );
}
