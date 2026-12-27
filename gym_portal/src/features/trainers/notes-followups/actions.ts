'use server';

import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import {
  createClientNote,
  createFollowUpTask,
  deleteClientNote,
  NotesFollowUpsUnavailableError,
  setFollowUpTaskStatus,
  updateClientNote,
  updateFollowUpTask,
} from './services/notes-followups.service';
import type {
  ClientNote,
  ClientNoteFieldErrors,
  FollowUpFieldErrors,
  FollowUpTask,
  FollowUpTaskStatus,
} from './types/notes-followups.types';

export type NoteActionResult =
  { ok: true; note: ClientNote } | { ok: false; errors?: ClientNoteFieldErrors; message: string };

export type FollowUpActionResult =
  | { ok: true; followUp: FollowUpTask }
  | { ok: false; errors?: FollowUpFieldErrors; message: string };

const str = (value: unknown, max = 1200) => (typeof value === 'string' ? value.slice(0, max) : '');

async function context(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

export async function saveClientNoteAction(args: {
  locale: string;
  noteId?: string | null;
  input: unknown;
}): Promise<NoteActionResult> {
  try {
    const ctx = await context(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const input = {
      memberId: str(raw.memberId, 64),
      title: str(raw.title, 200),
      content: str(raw.content, 2600),
    };
    const id = typeof args.noteId === 'string' && args.noteId ? args.noteId : null;
    const result = id ? await updateClientNote(ctx, id, input) : await createClientNote(ctx, input);
    if (!result.ok) {
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message:
          result.reason === 'not_found'
            ? 'This note is no longer available.'
            : 'Check the note details.',
      };
    }
    return { ok: true, note: result.note };
  } catch (error) {
    if (error instanceof NotesFollowUpsUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

export async function deleteClientNoteAction(args: {
  locale: string;
  noteId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const ctx = await context(args.locale);
    const result = await deleteClientNote(ctx, str(args.noteId, 64));
    if (!result.ok) return { ok: false, message: 'Note not found.' };
    return { ok: true };
  } catch (error) {
    if (error instanceof NotesFollowUpsUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

export async function saveFollowUpAction(args: {
  locale: string;
  followUpId?: string | null;
  input: unknown;
}): Promise<FollowUpActionResult> {
  try {
    const ctx = await context(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const input = {
      memberId: str(raw.memberId, 64),
      dueDate: str(raw.dueDate, 20),
      reason: str(raw.reason, 400),
    };
    const id = typeof args.followUpId === 'string' && args.followUpId ? args.followUpId : null;
    const result = id
      ? await updateFollowUpTask(ctx, id, input)
      : await createFollowUpTask(ctx, input);

    if (!result.ok) {
      const messages = {
        invalid: 'Check the follow-up details.',
        not_found: 'This follow-up is no longer available.',
        not_editable: 'Completed or cancelled follow-ups cannot be edited.',
        not_allowed: 'That action is not allowed.',
      } as const;
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message: messages[result.reason],
      };
    }
    return { ok: true, followUp: result.followUp };
  } catch (error) {
    if (error instanceof NotesFollowUpsUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

const VALID_STATUSES: FollowUpTaskStatus[] = ['DONE', 'CANCELLED'];

export async function changeFollowUpStatusAction(args: {
  locale: string;
  followUpId: string;
  status: FollowUpTaskStatus;
}): Promise<FollowUpActionResult> {
  try {
    const ctx = await context(args.locale);
    if (!VALID_STATUSES.includes(args.status)) {
      return { ok: false, message: 'That status change is not allowed.' };
    }
    const result = await setFollowUpTaskStatus(ctx, str(args.followUpId, 64), args.status);
    if (!result.ok) {
      return { ok: false, message: 'Unable to update this follow-up.' };
    }
    return { ok: true, followUp: result.followUp };
  } catch (error) {
    if (error instanceof NotesFollowUpsUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}
