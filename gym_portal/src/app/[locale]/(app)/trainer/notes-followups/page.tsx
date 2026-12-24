import { Suspense } from 'react';
import { NotesFollowUpsContent, NotesFollowUpsSkeleton } from '@/features/trainers/notes-followups/components/notes-followups';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/notes-followups'>) {
  return (
    <Suspense fallback={<NotesFollowUpsSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/notes-followups'>) {
  const { locale: raw } = await params;
  const { tab, followUpId } = await searchParams;
  return (
    <NotesFollowUpsContent
      locale={isLocale(raw) ? raw : defaultLocale}
      tab={typeof tab === 'string' ? tab : null}
      followUpId={typeof followUpId === 'string' ? followUpId : null}
    />
  );
}
