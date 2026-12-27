'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { LockIcon, SearchIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { saveClientNoteAction } from '../actions';
import { NOTES_LIMITS, validateClientNoteInput } from '../lib/notes-followups-rules';
import type { ClientNoteFieldErrors, NotesMemberOption } from '../types/notes-followups.types';
import { primaryButton } from './notes-status';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase';

/**
 * Borderless full-page writing canvas for creating a new private client note directly over
 * the gym backdrop, with searchable assigned-member pills and auto-expanding text.
 */
export function NewNoteCanvas({
  locale,
  members,
  defaultMemberId,
}: {
  locale: Locale;
  members: NotesMemberOption[];
  defaultMemberId?: string | null;
}) {
  const id = useId();
  const router = useRouter();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberId, setMemberId] = useState(
    defaultMemberId && members.some((m) => m.id === defaultMemberId)
      ? defaultMemberId
      : (members[0]?.id ?? '')
  );
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState<ClientNoteFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const backHref = `/${locale}/trainer/notes-followups?tab=notes`;

  useEffect(() => {
    const resize = () => {
      const el = bodyRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [content]);

  const matchingMembers = useMemo(() => {
    const term = memberSearch.trim().toLowerCase();
    if (!term) return members;
    return members.filter(
      (m) => m.fullName.toLowerCase().includes(term) || m.memberCode.toLowerCase().includes(term)
    );
  }, [members, memberSearch]);

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    const found = validateClientNoteInput({ memberId, title, content });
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
        noteId: null,
        input: { memberId, title, content },
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      router.push(`/${locale}/trainer/notes-followups/notes/${encodeURIComponent(result.note.id)}`);
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-4xl py-1 text-white sm:py-2">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <Link
          href={backHref}
          className="inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
        >
          ← Back
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={backHref} className={quietButton}>
            Cancel
          </Link>
          <button
            type="button"
            disabled={pending || members.length === 0}
            onClick={() => submit()}
            className={primaryButton}
          >
            {pending ? 'Saving…' : 'Save Note'}
          </button>
        </div>
      </div>

      {message && (
        <p
          role="alert"
          className="mb-4 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          {message}
        </p>
      )}

      <form onSubmit={submit} className="space-y-6">
        {/* Searchable Member Selector (pills, no dropdown) */}
        <div className="border-b border-white/15 pb-5">
          <div className="mb-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className={labelCls}>Assigned Member</span>
            <div className="relative sm:w-64">
              <label htmlFor={`${id}-msearch`} className="sr-only">
                Filter assigned members
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-white/50"
              />
              <input
                id={`${id}-msearch`}
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Filter members"
                className={`${field} h-8 w-full pr-2.5 pl-8 text-xs`}
              />
            </div>
          </div>

          {matchingMembers.length === 0 ? (
            <p className="text-xs text-white/60">No assigned members match your filter.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {matchingMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={memberId === member.id}
                  onClick={() => setMemberId(member.id)}
                  className={`inline-flex h-9 items-center gap-2 border px-3 text-xs font-semibold motion-safe:transition-colors ${
                    memberId === member.id
                      ? 'border-brand-400 bg-brand-400 text-black'
                      : 'border-white/20 bg-zinc-900/60 text-white/85 hover:bg-white/10'
                  }`}
                >
                  <span>{member.fullName}</span>
                  <span
                    className={`font-mono text-[11px] ${
                      memberId === member.id ? 'text-black/75' : 'text-brand-400'
                    }`}
                  >
                    {member.memberCode}
                  </span>
                </button>
              ))}
            </div>
          )}
          {errors?.memberId && <p className="mt-2 text-xs text-rose-200">{errors.memberId}</p>}
        </div>

        <header className="border-b border-white/15 pb-4">
          <span className="text-brand-400 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] uppercase">
            <LockIcon className="size-3.5" />
            New Private Note
          </span>
          <input
            aria-label="Note subject"
            value={title}
            maxLength={NOTES_LIMITS.titleMax}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            className="font-heading mt-3 w-full border-0 bg-transparent p-0 text-2xl leading-tight font-semibold tracking-[0.02em] text-white uppercase placeholder:text-white/35 focus:outline-none sm:text-4xl"
          />
          {errors?.title && <p className="mt-2 text-xs text-rose-200">{errors.title}</p>}
        </header>

        <div>
          <textarea
            ref={bodyRef}
            aria-label="Coaching observation"
            maxLength={NOTES_LIMITS.contentMax}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write coaching observations directly here..."
            className="min-h-72 w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-base leading-8 text-white/95 placeholder:text-white/35 focus:outline-none"
          />
          {errors?.content && <p className="mt-2 text-xs text-rose-200">{errors.content}</p>}
          <p className="mt-4 border-t border-white/10 pt-3 text-xs text-white/45">
            {content.trim().length}/{NOTES_LIMITS.contentMax} characters · Private to authorized
            trainers only
          </p>
        </div>
      </form>
    </div>
  );
}
