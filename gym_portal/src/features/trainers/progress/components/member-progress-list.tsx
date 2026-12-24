'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, CloseIcon, SearchIcon, UsersIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import type { ProgressMemberSummary } from '../types/member-progress.types';

const progressHref = (locale: Locale, memberId: string) =>
  `/${locale}/trainer/progress?memberId=${encodeURIComponent(memberId)}`;

/**
 * Assigned members list rendered as table-style row cards with search and filters at the top,
 * matching the My Members and Diet Plans explorers.
 */
export function MemberProgressList({
  locale,
  members,
  onSelectMember,
}: {
  locale: Locale;
  members: ProgressMemberSummary[];
  onSelectMember?: (memberId: string) => void;
}) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'with-plan' | 'without-plan'>('all');

  const branches = useMemo(
    () => [...new Set(members.map((m) => m.branchName))].sort(),
    [members]
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return members.filter((member) => {
      const matchesSearch =
        !term ||
        member.fullName.toLowerCase().includes(term) ||
        member.memberCode.toLowerCase().includes(term) ||
        (member.fitnessGoal?.toLowerCase().includes(term) ?? false);
      const matchesBranch = branch === 'all' || member.branchName === branch;
      const matchesPlan =
        planFilter === 'all' ||
        (planFilter === 'with-plan' && member.activePlanTitle !== null) ||
        (planFilter === 'without-plan' && member.activePlanTitle === null);
      return matchesSearch && matchesBranch && matchesPlan;
    });
  }, [members, search, branch, planFilter]);

  const filtered = search.trim() !== '' || branch !== 'all' || planFilter !== 'all';

  const reset = () => {
    setSearch('');
    setBranch('all');
    setPlanFilter('all');
  };

  const open = (memberId: string) => (event: React.MouseEvent) => {
    if (!onSelectMember) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    onSelectMember(memberId);
  };

  const edges = 'border-y first:border-l last:border-r';
  const head = `${edges} border-white/20 bg-black/70 py-4 font-semibold`;
  const cell = `${edges} border-white/15 bg-zinc-900/75 group-hover:bg-zinc-800/80 motion-safe:transition-colors`;
  const rowLink =
    'focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 border border-white/20 px-3 text-xs font-semibold whitespace-nowrap text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2';

  if (members.length === 0) {
    return (
      <section className="border border-white/15 bg-zinc-900/75 px-6 py-14 text-center">
        <span className="mx-auto grid size-11 place-items-center border border-white/20 bg-white/10">
          <UsersIcon className="size-5 text-white/80" />
        </span>
        <h3 className="font-heading mt-4 text-xl font-semibold tracking-[0.02em] uppercase">
          No Members Assigned
        </h3>
        <p className="mt-1 text-sm text-white/70">
          Member progress records will appear here once members are assigned to you.
        </p>
      </section>
    );
  }

  return (
    <>
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_13rem_13rem]">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search assigned members by name, code, or goal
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
            placeholder="Search name, member code, or goal"
            autoComplete="off"
            className={`${field} w-full pr-3 pl-9`}
          />
        </div>

        <select
          aria-label="Filter by branch"
          value={branch}
          onChange={(event) => setBranch(event.target.value)}
          className={`${field} px-3`}
        >
          <option value="all" className="bg-zinc-900">
            All branches
          </option>
          {branches.map((branchName) => (
            <option key={branchName} value={branchName} className="bg-zinc-900">
              {branchName}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by active workout plan"
          value={planFilter}
          onChange={(event) =>
            setPlanFilter(event.target.value as 'all' | 'with-plan' | 'without-plan')
          }
          className={`${field} px-3`}
        >
          <option value="all" className="bg-zinc-900">
            All workout plans
          </option>
          <option value="with-plan" className="bg-zinc-900">
            Has active plan
          </option>
          <option value="without-plan" className="bg-zinc-900">
            No active plan
          </option>
        </select>
      </div>

      <p className="mb-3 text-sm font-semibold text-white" aria-live="polite">
        {filtered ? (
          <>
            Showing {visible.length} of {members.length} assigned members
          </>
        ) : (
          <>
            Assigned Members <span className="text-white/60">({members.length})</span>
          </>
        )}
      </p>

      {visible.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">
            No assigned members match your search or filters.
          </p>
          <button type="button" onClick={reset} className={`${quietButton} mt-4`}>
            <CloseIcon className="size-4" />
            Clear search and filters
          </button>
        </section>
      ) : (
        <>
          <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
            <thead>
              <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase">
                <th scope="col" className={`${head} px-3.5`}>
                  Member
                </th>
                <th scope="col" className={`${head} px-2.5`}>
                  Member code
                </th>
                <th scope="col" className={`${head} px-2.5`}>
                  Branch
                </th>
                <th scope="col" className={`${head} hidden px-2.5 lg:table-cell`}>
                  Fitness goal
                </th>
                <th scope="col" className={`${head} px-2.5`}>
                  Active workout plan
                </th>
                <th scope="col" className={`${head} px-3.5 text-right`}>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((member) => (
                <tr key={member.id} className="group">
                  <td className={`${cell} px-3.5 py-3`}>
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white"
                      >
                        {member.initials}
                      </span>
                      <Link
                        href={progressHref(locale, member.id)}
                        onClick={open(member.id)}
                        className="focus-visible:outline-brand-400 hover:text-brand-300 text-sm font-semibold text-white focus-visible:outline-2"
                      >
                        {member.fullName}
                      </Link>
                    </div>
                  </td>
                  <td
                    className={`${cell} text-brand-400 px-2.5 py-3 font-mono text-sm font-semibold tracking-wide`}
                  >
                    {member.memberCode}
                  </td>
                  <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                    {member.branchName}
                  </td>
                  <td className={`${cell} hidden px-2.5 py-3 text-sm text-white/85 lg:table-cell`}>
                    {member.fitnessGoal ?? <span className="text-white/45">Not set</span>}
                  </td>
                  <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                    {member.activePlanTitle ?? (
                      <span className="text-white/45">No active plan</span>
                    )}
                  </td>
                  <td className={`${cell} px-3.5 py-3 text-right`}>
                    <Link
                      href={progressHref(locale, member.id)}
                      onClick={open(member.id)}
                      aria-label={`View progress for ${member.fullName}`}
                      className={rowLink}
                    >
                      View progress
                      <ChevronRightIcon className="size-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="space-y-2 md:hidden">
            {visible.map((member) => (
              <li key={member.id}>
                <Link
                  href={progressHref(locale, member.id)}
                  onClick={open(member.id)}
                  className="focus-visible:outline-brand-400 flex items-center gap-3 border border-white/15 bg-zinc-900/75 px-3.5 py-3 hover:bg-zinc-800/80 focus-visible:outline-2"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white"
                  >
                    {member.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-semibold text-white">
                        {member.fullName}
                      </span>
                      <span className="text-brand-400 shrink-0 font-mono text-xs font-semibold">
                        {member.memberCode}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-white/60">
                      {member.branchName}
                      {member.fitnessGoal ? ` · ${member.fitnessGoal}` : ''}
                    </span>
                    <span className="mt-1 block truncate text-xs text-white/75">
                      {member.activePlanTitle ?? 'No active workout plan'}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 shrink-0 text-white/50" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
