import { Suspense } from 'react';
import { ManagerMembersContent, ManagerMembersSkeleton } from '@/features/manager/members';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerMembersPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default function Page({ params, searchParams }: ManagerMembersPageProps) {
  return (
    <Suspense fallback={<ManagerMembersSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: ManagerMembersPageProps) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerMembersContent locale={locale} initialTab={tab} />;
}
