import { Suspense } from 'react';
import {
  NewClientNoteContent,
  NotesFollowUpsSkeleton,
} from '@/features/trainers/notes-followups/components/notes-followups';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/notes-followups/notes/new'>) {
  return (
    <Suspense fallback={<NotesFollowUpsSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/notes-followups/notes/new'>) {
  const { locale: raw } = await params;
  const { member } = await searchParams;
  return (
    <NewClientNoteContent
      locale={isLocale(raw) ? raw : defaultLocale}
      memberId={typeof member === 'string' ? member : null}
    />
  );
}
