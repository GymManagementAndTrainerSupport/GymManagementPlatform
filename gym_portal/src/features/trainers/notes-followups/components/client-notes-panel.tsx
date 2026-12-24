'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, CloseIcon, LockIcon, PlusIcon, SearchIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import type { ClientNote, NotesMemberOption } from '../types/notes-followups.types';
import { formatShortDate, primaryButton } from './notes-status';

export const noteHref = (locale: Locale, noteId: string) =>
  `/${locale}/trainer/notes-followups/notes/${encodeURIComponent(noteId)}`;

export const newNoteHref = (locale: Locale, memberId?: string) =>
  memberId
    ? `/${locale}/trainer/notes-followups/notes/new?member=${encodeURIComponent(memberId)}`
    : `/${locale}/trainer/notes-followups/notes/new`;

/**
 * Compact clickable list of private client notes. Does not inline full note bodies on list cards
 * (long notes stay clean); opening any card navigates to the full-page reading/editing canvas.
 */
export function ClientNotesPanel({
  locale,
  notes,
  members,
}: {
  locale: Locale;
  notes: ClientNote[];
  members: NotesMemberOption[];
}) {
  const searchId = useId();
  const filterPanelId = useId();
  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return notes
      .filter(
        (note) =>
          (!term ||
            note.title.toLowerCase().includes(term) ||
            note.content.toLowerCase().includes(term) ||
            note.memberName.toLowerCase().includes(term) ||
            note.memberCode.toLowerCase().includes(term)) &&
          (memberFilter === 'all' || note.memberId === memberFilter)
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, search, memberFilter]);

  const filtered = search.trim() !== '' || memberFilter !== 'all';
  const activeFilterCount = memberFilter !== 'all' ? 1 : 0;

  return (
    <div>
      {/* Search + Filter toggle + New Note link */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor={searchId} className="sr-only">
              Search private notes by title, content, or member name
            </label>
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
            />
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search note title, content, or member"
              autoComplete="off"
              className={`${field} w-full pr-3 pl-9`}
            />
          </div>

          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={filterPanelId}
            onClick={() => setFiltersOpen((open) => !open)}
            className={`${quietButton} ${
              filtersOpen || activeFilterCount > 0 ? 'border-brand-400/60' : ''
            }`}
          >
            Filters
            {activeFilterCount > 0 && (
              <span className="bg-brand-400 grid min-w-5 place-items-center px-1 text-[11px] font-bold text-black">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {members.length > 0 && (
          <Link
            href={newNoteHref(locale, memberFilter !== 'all' ? memberFilter : undefined)}
            className={primaryButton}
          >
            <PlusIcon className="size-4" />
            New Note
          </Link>
        )}
      </div>

      {/* Member filter pills (no select dropdown) */}
      {filtersOpen && (
        <div
          id={filterPanelId}
          className="mb-4 border border-white/15 bg-black/60 p-4"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase">
              Filter by Assigned Member
            </span>
            {memberFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setMemberFilter('all')}
                className="text-xs font-semibold text-white/65 hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={memberFilter === 'all'}
              onClick={() => setMemberFilter('all')}
              className={`h-8 border px-3 text-xs font-semibold motion-safe:transition-colors ${
                memberFilter === 'all'
                  ? 'border-brand-400 bg-brand-400 text-black'
                  : 'border-white/20 bg-zinc-900/75 text-white/80 hover:bg-white/10'
              }`}
            >
              All members
            </button>
            {members.map((member) => (
              <button
                key={member.id}
                type="button"
                aria-pressed={memberFilter === member.id}
                onClick={() => setMemberFilter(member.id)}
                className={`h-8 border px-3 text-xs font-semibold motion-safe:transition-colors ${
                  memberFilter === member.id
                    ? 'border-brand-400 bg-brand-400 text-black'
                    : 'border-white/20 bg-zinc-900/75 text-white/80 hover:bg-white/10'
                }`}
              >
                {member.fullName}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-white" aria-live="polite">
          {filtered ? (
            <>
              Showing {visible.length} of {notes.length} notes
            </>
          ) : (
            <>
              Private Notes <span className="text-white/60">({notes.length})</span>
            </>
          )}
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
          <LockIcon className="size-3.5" />
          Visible to authorized trainers only
        </span>
      </div>

      {notes.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <h3 className="font-heading text-lg font-semibold tracking-[0.02em] uppercase">
            No Private Notes Yet
          </h3>
          <p className="mt-1 text-sm text-white/70">
            Record coaching cues, session observations, or client context for your assigned
            members.
          </p>
          {members.length > 0 && (
            <Link href={newNoteHref(locale)} className={`${primaryButton} mt-5`}>
              <PlusIcon className="size-4" />
              New Note
            </Link>
          )}
        </section>
      ) : visible.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">
            No notes match your search or filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setMemberFilter('all');
            }}
            className={`${quietButton} mt-4`}
          >
            <CloseIcon className="size-4" />
            Clear filters
          </button>
        </section>
      ) : (
        <ul className="space-y-2">
          {visible.map((note) => {
            const wasEdited = note.updatedAt !== note.createdAt;
            return (
              <li key={note.id}>
                <Link
                  href={noteHref(locale, note.id)}
                  className="focus-visible:outline-brand-400 group flex items-center justify-between gap-4 border border-white/15 bg-zinc-900/75 px-4 py-3.5 hover:border-white/30 hover:bg-zinc-800/80 focus-visible:outline-2"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white"
                    >
                      {note.memberInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="group-hover:text-brand-300 truncate text-sm font-semibold text-white">
                        {note.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/60">
                        <span className="font-medium text-white/80">{note.memberName}</span>
                        <span className="text-brand-400 font-mono">{note.memberCode}</span>
                        <span>· Created {formatShortDate(note.createdAt)}</span>
                        {wasEdited && <span>· Updated {formatShortDate(note.updatedAt)}</span>}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-white/70 group-hover:text-white">
                    <span className="hidden sm:inline">Read note</span>
                    <ChevronRightIcon className="size-4" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
