import { Suspense } from 'react';
import {
  MemberMembershipContent,
  MemberMembershipSkeleton,
} from '@/features/members/membership/components/member-membership';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<MemberMembershipSkeleton />}>
      <MemberMembershipContent locale={locale} />
    </Suspense>
  );
}
