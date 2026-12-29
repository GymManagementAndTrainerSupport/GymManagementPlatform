import { Suspense } from 'react';
import { DeskMembersContent, DeskMembersSkeleton } from '@/features/desk/members';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<DeskMembersSkeleton />}>
      <DeskMembersContent locale={locale} />
    </Suspense>
  );
}
