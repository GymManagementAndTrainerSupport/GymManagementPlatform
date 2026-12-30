import { Suspense } from 'react';
import {
  ManagerMembershipPlansContent,
  ManagerMembershipPlansSkeleton,
} from '@/features/manager/membership-plans';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerMembershipPlansPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default function Page({ params, searchParams }: ManagerMembershipPlansPageProps) {
  return (
    <Suspense fallback={<ManagerMembershipPlansSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: ManagerMembershipPlansPageProps) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerMembershipPlansContent locale={locale} initialTab={tab} />;
}
