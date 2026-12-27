import { Suspense } from 'react';
import {
  ClientNoteDetailContent,
  NotesFollowUpsSkeleton,
} from '@/features/trainers/notes-followups/components/notes-followups';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
}: PageProps<'/[locale]/trainer/notes-followups/notes/[noteId]'>) {
  return (
    <Suspense fallback={<NotesFollowUpsSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({
  params,
}: Pick<PageProps<'/[locale]/trainer/notes-followups/notes/[noteId]'>, 'params'>) {
  const { locale: raw, noteId } = await params;
  return <ClientNoteDetailContent locale={isLocale(raw) ? raw : defaultLocale} noteId={noteId} />;
}
