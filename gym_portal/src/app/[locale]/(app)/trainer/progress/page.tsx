import { Suspense } from 'react';
import { MemberProgressContent, MemberProgressSkeleton } from '@/features/trainers/progress/components/member-progress';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/progress'>) {
  return (
    <Suspense fallback={<MemberProgressSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/progress'>) {
  const { locale: raw } = await params;
  const { memberId, member, range } = await searchParams;
  const selectedMember =
    typeof memberId === 'string'
      ? memberId
      : typeof member === 'string'
        ? member
        : null;

  return (
    <MemberProgressContent
      locale={isLocale(raw) ? raw : defaultLocale}
      memberId={selectedMember}
      range={typeof range === 'string' ? range : null}
    />
  );
}
