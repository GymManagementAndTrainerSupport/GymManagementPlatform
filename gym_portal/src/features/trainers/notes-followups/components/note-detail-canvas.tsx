'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { LockIcon, PencilIcon, TrashIcon } from '@/shared/ui/icons';
import { deleteClientNoteAction, saveClientNoteAction } from '../actions';
import { NOTES_LIMITS, validateClientNoteInput } from '../lib/notes-followups-rules';
import type { ClientNote, ClientNoteFieldErrors } from '../types/notes-followups.types';
import { formatShortDate } from './notes-status';

/**
 * Full-page reading and editing canvas directly over the backdrop: no card borders, no boxed
 * textareas, no internal scrollbars — text flows naturally at full height on the page.
 */
export function NoteDetailCanvas({
  locale,
  initialNote,
}: {
  locale: Locale;
  initialNote: ClientNote;
}) {
  const router = useRouter();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [note, setNote] = useState(initialNote);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(initialNote.title);
  const [content, setContent] = useState(initialNote.content);
  const [errors, setErrors] = useState<ClientNoteFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const backHref = `/${locale}/trainer/notes-followups?tab=notes`;
  const wasEdited = note.updatedAt !== note.createdAt;

  // Auto-expand the borderless editing surface to match the full document height.
  useEffect(() => {
    if (!editing) return;
    const resize = () => {
      const el = bodyRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [editing, content]);

  const startEdit = () => {
    setTitle(note.title);
    setContent(note.content);
    setErrors(null);
    setMessage(null);
    setConfirmDelete(false);
    setEditing(true);
  };

  const handleSave = (event?: React.FormEvent) => {
    event?.preventDefault();
    const found = validateClientNoteInput({ memberId: note.memberId, title, content });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage('Check the highlighted note details.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveClientNoteAction({
        locale,
        noteId: note.id,
        input: { memberId: note.memberId, title, content },
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      setNote(result.note);
      setEditing(false);
      router.refresh();
    });
  };

  const handleDelete = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteClientNoteAction({ locale, noteId: note.id });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      router.push(backHref);
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-4xl py-1 text-white sm:py-2">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={backHref}
            className="inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
          >
            ← Back
          </Link>
          <span aria-hidden="true" className="text-white/25">
            |
          </span>
          <span className="text-brand-400 text-sm font-semibold">{note.memberName}</span>
        </div>

        {!editing && (
          <div className="ml-auto flex flex-col items-end">
            <div className="flex min-h-10 items-center gap-1">
              <button
                type="button"
                disabled={pending}
                onClick={startEdit}
                aria-label="Edit note"
                title="Edit note"
                className="focus-visible:outline-brand-400 inline-flex size-7 items-center justify-center text-white/60 hover:text-white focus-visible:outline-2"
              >
                <PencilIcon className="size-3.5" />
              </button>
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleDelete}
                    className="px-1.5 py-0.5 text-xs font-semibold text-rose-400 hover:text-rose-300"
                  >
                    {pending ? 'Deleting…' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmDelete(false)}
                    className="px-1.5 py-0.5 text-xs font-semibold text-white/60 hover:text-white"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete note"
                  title="Delete note"
                  className="focus-visible:outline-brand-400 inline-flex size-7 items-center justify-center text-white/60 hover:text-rose-400 focus-visible:outline-2"
                >
                  <TrashIcon className="size-3.5" />
                </button>
              )}
            </div>
            {confirmDelete && (
              <p role="alert" className="text-right text-xs text-rose-400">
                Delete this private note? This cannot be undone.
              </p>
            )}
          </div>
        )}
      </div>

      {message && (
        <p
          role="alert"
          className="mb-4 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          {message}
        </p>
      )}

      {editing ? (
        <form onSubmit={handleSave}>
          <header className="border-b border-white/15 pb-4">
            <input
              aria-label="Note subject"
              value={title}
              maxLength={NOTES_LIMITS.titleMax}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className="font-heading w-full border-0 bg-transparent p-0 text-2xl leading-tight font-semibold tracking-[0.02em] text-white uppercase placeholder:text-white/35 focus:outline-none sm:text-4xl"
            />
            {errors?.title && <p className="mt-2 text-xs text-rose-200">{errors.title}</p>}
          </header>

          <div className="mt-6">
            <textarea
              ref={bodyRef}
              aria-label="Coaching observation"
              maxLength={NOTES_LIMITS.contentMax}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your coaching observation directly here..."
              className="min-h-72 w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-base leading-8 text-white/95 placeholder:text-white/35 focus:outline-none"
            />
            {errors?.content && <p className="mt-2 text-xs text-rose-200">{errors.content}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <p className="text-xs text-white/45">
                {content.trim().length}/{NOTES_LIMITS.contentMax} characters · Private to authorized
                trainers only
              </p>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setEditing(false)}
                  className="focus-visible:outline-brand-400 inline-flex h-8 items-center justify-center border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 motion-safe:transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-8 items-center justify-center px-3 text-xs font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors"
                >
                  {pending ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <article>
          <header className="border-b border-white/15 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-brand-400 inline-flex items-center gap-1.5 font-bold tracking-[0.12em] uppercase">
                <LockIcon className="size-3.5" />
                Private Note
              </span>
              <div className="flex flex-wrap gap-x-4 text-white/55">
                <span>Created {formatShortDate(note.createdAt)}</span>
                {wasEdited && <span>Updated {formatShortDate(note.updatedAt)}</span>}
              </div>
            </div>
            <h2 className="font-heading mt-3 text-2xl leading-tight font-semibold tracking-[0.02em] text-white uppercase sm:text-4xl">
              {note.title}
            </h2>
          </header>

          <div className="mt-6 text-base leading-8 whitespace-pre-line text-white/95">
            {note.content}
          </div>
        </article>
      )}
    </div>
  );
}
