import { Suspense } from 'react';
import {
  MemberDashboardContent,
} from '@/features/members/dashboard/components/member-dashboard';
import {
  MemberDashboardSkeleton,
} from '@/features/members/dashboard/components/member-dashboard-skeleton';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<MemberDashboardSkeleton />}>
      <MemberDashboardContent locale={locale} />
    </Suspense>
  );
}
