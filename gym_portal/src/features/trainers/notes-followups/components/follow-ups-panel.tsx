'use client';

import { useId, useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CheckIcon, CloseIcon, PlusIcon, SearchIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { changeFollowUpStatusAction } from '../actions';
import { isFollowUpEditable, isFollowUpOverdue } from '../lib/notes-followups-rules';
import type {
  FollowUpFilterStatus,
  FollowUpTask,
  FollowUpTaskStatus,
  NotesMemberOption,
} from '../types/notes-followups.types';
import {
  FollowUpStatusBadge,
  formatShortDate,
  MemberContextHeader,
  primaryButton,
} from './notes-status';

const STATUS_PILLS: { id: FollowUpFilterStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'DONE', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

/**
 * Follow-up tasks manager: filters by status, search, and assigned-member filter panel (no
 * dropdown select box), with Mark Completed, Edit, and Cancel actions.
 */
export function FollowUpsPanel({
  locale,
  followUps,
  members,
  todayDate,
  highlightedId,
  onAddFollowUp,
  onEditFollowUp,
  onUpdatedFollowUp,
}: {
  locale: Locale;
  followUps: FollowUpTask[];
  members: NotesMemberOption[];
  todayDate: string;
  highlightedId?: string | null;
  onAddFollowUp: (defaultMemberId?: string) => void;
  onEditFollowUp: (task: FollowUpTask) => void;
  onUpdatedFollowUp: (task: FollowUpTask, notice: string) => void;
}) {
  const searchId = useId();
  const filterPanelId = useId();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FollowUpFilterStatus>('all');
  const [memberFilter, setMemberFilter] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return followUps
      .filter((task) => {
        const overdue = isFollowUpOverdue(task, todayDate);
        const matchesSearch =
          !term ||
          task.reason.toLowerCase().includes(term) ||
          task.memberName.toLowerCase().includes(term) ||
          task.memberCode.toLowerCase().includes(term);

        const matchesStatus =
          statusFilter === 'all' ||
          (statusFilter === 'overdue' && overdue) ||
          (statusFilter === 'upcoming' && task.status === 'OPEN' && !overdue) ||
          (statusFilter === 'DONE' && task.status === 'DONE') ||
          (statusFilter === 'CANCELLED' && task.status === 'CANCELLED');

        const matchesMember = memberFilter === 'all' || task.memberId === memberFilter;
        return matchesSearch && matchesStatus && matchesMember;
      })
      .sort((a, b) => {
        const rank = (t: FollowUpTask) =>
          t.status !== 'OPEN' ? 2 : isFollowUpOverdue(t, todayDate) ? 0 : 1;
        return rank(a) - rank(b) || a.dueDate.localeCompare(b.dueDate);
      });
  }, [followUps, search, statusFilter, memberFilter, todayDate]);

  const filtered = search.trim() !== '' || statusFilter !== 'all' || memberFilter !== 'all';
  const activeMemberCount = memberFilter !== 'all' ? 1 : 0;

  const changeStatus = (followUpId: string, status: FollowUpTaskStatus, msg: string) => {
    setError(null);
    startTransition(async () => {
      const result = await changeFollowUpStatusAction({ locale, followUpId, status });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onUpdatedFollowUp(result.followUp, msg);
    });
  };

  return (
    <div>
      {/* Status filter pills + New Follow-up CTA */}
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter follow-ups by status"
          className="flex flex-wrap gap-1.5"
        >
          {STATUS_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              aria-pressed={statusFilter === pill.id}
              onClick={() => setStatusFilter(pill.id)}
              className={`h-9 border px-3 text-xs font-semibold motion-safe:transition-colors ${
                statusFilter === pill.id
                  ? 'border-brand-400 bg-brand-400 text-black'
                  : 'border-white/20 bg-black/40 text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={members.length === 0}
          onClick={() => onAddFollowUp(memberFilter !== 'all' ? memberFilter : undefined)}
          className={primaryButton}
        >
          <PlusIcon className="size-4" />
          New Follow-up
        </button>
      </div>

      {/* Search + Member filter button (no select dropdown) */}
      <div className="mb-4 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor={searchId} className="sr-only">
            Search follow-ups by action or member name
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
            placeholder="Search action description or member name"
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
            filtersOpen || activeMemberCount > 0 ? 'border-brand-400/60' : ''
          }`}
        >
          Filters
          {activeMemberCount > 0 && (
            <span className="bg-brand-400 grid min-w-5 place-items-center px-1 text-[11px] font-bold text-black">
              {activeMemberCount}
            </span>
          )}
        </button>
      </div>

      {filtersOpen && (
        <div id={filterPanelId} className="mb-4 border border-white/15 bg-black/60 p-4">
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

      {error && (
        <p
          role="alert"
          className="mb-4 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          {error}
        </p>
      )}

      <p className="mb-3 text-sm font-semibold text-white" aria-live="polite">
        {filtered ? (
          <>
            Showing {visible.length} of {followUps.length} follow-ups
          </>
        ) : (
          <>
            Follow-up Tasks <span className="text-white/60">({followUps.length})</span>
          </>
        )}
      </p>

      {followUps.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <h3 className="font-heading text-lg font-semibold tracking-[0.02em] uppercase">
            No Follow-up Tasks
          </h3>
          <p className="mt-1 text-sm text-white/70">
            Create a follow-up reminder linked to an assigned member so important check-ins are not
            missed.
          </p>
          {members.length > 0 && (
            <button
              type="button"
              onClick={() => onAddFollowUp()}
              className={`${primaryButton} mt-5`}
            >
              <PlusIcon className="size-4" />
              New Follow-up
            </button>
          )}
        </section>
      ) : visible.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">
            No follow-ups match your search or filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setMemberFilter('all');
            }}
            className={`${quietButton} mt-4`}
          >
            <CloseIcon className="size-4" />
            Clear filters
          </button>
        </section>
      ) : (
        <ul className="space-y-3">
          {visible.map((task) => {
            const overdue = isFollowUpOverdue(task, todayDate);
            const editable = isFollowUpEditable(task);
            const isHighlighted = highlightedId === task.id;
            return (
              <li
                key={task.id}
                className={`border p-4 sm:p-5 ${
                  overdue
                    ? 'border-l-2 border-rose-300/35 border-l-rose-400 bg-zinc-900/80'
                    : isHighlighted
                      ? 'border-brand-400/70 bg-zinc-900/85'
                      : task.status === 'OPEN'
                        ? 'border-white/15 bg-zinc-900/75'
                        : 'border-white/10 bg-black/45 opacity-80'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <MemberContextHeader
                        locale={locale}
                        memberId={task.memberId}
                        memberName={task.memberName}
                        memberInitials={task.memberInitials}
                        memberCode={task.memberCode}
                      />
                      <FollowUpStatusBadge status={task.status} overdue={overdue} />
                    </div>

                    <p className="text-sm leading-relaxed text-white/90">{task.reason}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/55">
                      <span className={overdue ? 'font-semibold text-rose-200' : ''}>
                        Due {task.dueDate === todayDate ? 'Today' : formatShortDate(task.dueDate)}
                      </span>
                      {task.completedAt && (
                        <span>Completed {formatShortDate(task.completedAt)}</span>
                      )}
                    </div>
                  </div>

                  {editable && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          changeStatus(
                            task.id,
                            'DONE',
                            `Completed follow-up for ${task.memberName}.`
                          )
                        }
                        className="border-brand-400/45 bg-brand-400/15 text-brand-300 hover:bg-brand-400/25 inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold"
                      >
                        <CheckIcon className="size-3.5" />
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => onEditFollowUp(task)}
                        className="border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          changeStatus(
                            task.id,
                            'CANCELLED',
                            `Cancelled follow-up for ${task.memberName}.`
                          )
                        }
                        className="border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white/70 hover:border-white/35 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
