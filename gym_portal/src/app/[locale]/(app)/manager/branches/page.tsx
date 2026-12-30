import { Suspense } from 'react';
import { ManagerBranchesContent, ManagerBranchesSkeleton } from '@/features/manager/branches';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<ManagerBranchesSkeleton />}>
      <ManagerBranchesContent locale={locale} />
    </Suspense>
  );
}
