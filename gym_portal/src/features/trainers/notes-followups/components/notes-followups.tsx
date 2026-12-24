import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import { glassPanel, pageTitle } from '../../members/components/styles';
import {
  getClientNote,
  getNotesFollowUpsData,
  NotesFollowUpsUnavailableError,
} from '../services/notes-followups.service';
import type { NotesFollowUpsTab } from '../types/notes-followups.types';

const NewNoteCanvas = dynamic(
  () => import('./new-note-canvas').then((mod) => mod.NewNoteCanvas),
  { loading: () => <NotesFollowUpsSkeleton /> }
);
const NoteDetailCanvas = dynamic(
  () => import('./note-detail-canvas').then((mod) => mod.NoteDetailCanvas),
  { loading: () => <NotesFollowUpsSkeleton /> }
);
const NotesFollowUpsExplorer = dynamic(
  () => import('./notes-followups-explorer').then((mod) => mod.NotesFollowUpsExplorer),
  { loading: () => <NotesFollowUpsSkeleton /> }
);

function resolveTab(raw: string | null | undefined): NotesFollowUpsTab {
  if (raw === 'reminders' || raw === 'history' || raw === 'follow-ups') return 'follow-ups';
  return 'notes';
}

function NotesFollowUpsError({ message }: { message: string }) {
  return (
    <div className="py-1 text-white sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>Client Notes &amp; Follow-ups</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load notes and follow-ups</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

/**
 * Private trainer client notes & follow-up task manager, strictly scoped to the signed-in
 * trainer's assigned members.
 */
export async function NotesFollowUpsContent({
  locale,
  tab,
  followUpId,
}: {
  locale: Locale;
  tab?: string | null;
  followUpId?: string | null;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = { trainerId: session.user.id, gymId: session.gym?.id };

  let data;
  try {
    data = await getNotesFollowUpsData(ctx);
  } catch (error) {
    return (
      <NotesFollowUpsError
        message={
          error instanceof NotesFollowUpsUnavailableError
            ? error.message
            : 'Something went wrong while loading your notes and follow-ups. Please try again.'
        }
      />
    );
  }

  return (
    <NotesFollowUpsExplorer
      locale={locale}
      initialData={data}
      initialTab={resolveTab(tab)}
      initialFollowUpId={followUpId ?? null}
    />
  );
}

export async function ClientNoteDetailContent({
  locale,
  noteId,
}: {
  locale: Locale;
  noteId: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = { trainerId: session.user.id, gymId: session.gym?.id };

  let result;
  try {
    result = await getClientNote(ctx, noteId);
  } catch (error) {
    return (
      <NotesFollowUpsError
        message={
          error instanceof NotesFollowUpsUnavailableError
            ? error.message
            : 'Unable to load this note right now.'
        }
      />
    );
  }

  if (!result.note) notFound();
  return <NoteDetailCanvas locale={locale} initialNote={result.note} />;
}

export async function NewClientNoteContent({
  locale,
  memberId,
}: {
  locale: Locale;
  memberId?: string | null;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = { trainerId: session.user.id, gymId: session.gym?.id };

  let data;
  try {
    data = await getNotesFollowUpsData(ctx);
  } catch (error) {
    return (
      <NotesFollowUpsError
        message={
          error instanceof NotesFollowUpsUnavailableError
            ? error.message
            : 'Unable to load your assigned members right now.'
        }
      />
    );
  }

  return (
    <NewNoteCanvas locale={locale} members={data.members} defaultMemberId={memberId ?? null} />
  );
}

export function NotesFollowUpsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading client notes and follow-ups"
      className="py-1 text-white sm:py-2"
    >
      <div className="mb-5 space-y-2">
        <div className="h-9 w-80 animate-pulse bg-white/20" />
        <div className="h-4 w-96 animate-pulse bg-white/10" />
      </div>
      <div className="mb-5 h-10 w-64 animate-pulse border border-white/10 bg-white/5" />
      <div className="space-y-3">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="h-20 animate-pulse border border-white/10 bg-white/5" />
        ))}
      </div>
    </div>
  );
}
