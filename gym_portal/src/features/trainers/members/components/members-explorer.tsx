'use client';

import { useId, useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon, SearchIcon, UsersIcon } from '@/shared/ui/icons';
import {
  ACTIVITY_ORDER,
  DEFAULT_QUERY,
  STATUS_ORDER,
  activityOf,
  applyMembersQuery,
  countBy,
  isFiltered,
} from '../lib/members-query';
import type {
  MemberActivity,
  MemberSort,
  MembersQuery,
  TrainerMembersData,
} from '../types/trainer-members.types';
import { STATUS_LABELS } from './member-status';
import { MemberDetailsModal } from './member-details-modal';
import { MembersTable } from './members-table';
import { field, glassPanel, pageTitle, quietButton } from './styles';

const SORT_LABELS: Record<MemberSort, string> = {
  name: 'Name (A–Z)',
  'recently-assigned': 'Recently assigned',
  'last-check-in': 'Last check-in',
};

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${field} w-full px-3`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-zinc-900">
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Header, search, filters and the list. Works on the trainer's own members only (the service
 * removed everyone else); every count comes from that list.
 */
export function MembersExplorer({ locale, data }: { locale: Locale; data: TrainerMembersData }) {
  const searchId = useId();
  const panelId = useId();
  const [query, setQuery] = useState<MembersQuery>(DEFAULT_QUERY);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const { members, inactivityDays } = data;
  const total = members.length;
  const openMember = members.find((member) => member.id === openMemberId) ?? null;

  const visible = useMemo(
    () => applyMembersQuery(members, query, inactivityDays),
    [members, query, inactivityDays]
  );
  const statusCounts = useMemo(() => countBy(members, (m) => m.membershipStatus), [members]);
  const activityCounts = useMemo(
    () => countBy(members, (m) => activityOf(m, inactivityDays)),
    [members, inactivityDays]
  );

  const set = <K extends keyof MembersQuery>(key: K, value: MembersQuery[K]) =>
    setQuery((current) => ({ ...current, [key]: value }));
  const activeFilters = [query.branch, query.status, query.activity].filter(
    (v) => v !== 'all'
  ).length;
  const filtered = isFiltered(query);
  const reset = () => setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));

  const ACTIVITY_LABELS: Record<MemberActivity, string> = {
    RECENT: `Checked in within ${inactivityDays} days`,
    INACTIVE: `No check-in for ${inactivityDays}+ days`,
    NEVER: 'Never checked in',
  };

  return (
    <div className="py-1 sm:py-2">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className={pageTitle}>My Members</h2>
          <p className="mt-1 text-sm text-white/80">View and manage the members assigned to you.</p>
        </div>
        {total > 0 && (
          <div className="flex gap-2 lg:w-[28rem]">
            <div className="relative min-w-0 flex-1">
              <label htmlFor={searchId} className="sr-only">
                Search members by name or member code
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
              />
              <input
                id={searchId}
                type="search"
                value={query.search}
                onChange={(event) => set('search', event.target.value)}
                placeholder="Search name or member code"
                autoComplete="off"
                className={`${field} w-full pr-3 pl-9`}
              />
            </div>
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls={panelId}
              onClick={() => setFiltersOpen((open) => !open)}
              className={`${quietButton} ${filtersOpen || activeFilters > 0 ? 'border-brand-400/60' : ''}`}
            >
              Filters
              {activeFilters > 0 && (
                <span className="bg-brand-400 grid min-w-5 place-items-center px-1 text-[11px] font-bold text-black">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {total === 0 ? (
        <section className={`${glassPanel} px-6 py-14 text-center`}>
          <span className="mx-auto grid size-11 place-items-center border border-white/20 bg-white/10">
            <UsersIcon className="size-5 text-white/80" />
          </span>
          <h3 className="font-heading mt-4 text-xl font-semibold tracking-[0.02em] uppercase">
            No Members Assigned
          </h3>
          <p className="mt-1 text-sm text-white/70">Members assigned to you will appear here.</p>
        </section>
      ) : (
        <>
          {filtersOpen && (
            <div
              id={panelId}
              className={`${glassPanel} mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] lg:items-end`}
            >
              <SelectField
                label="Branch"
                value={query.branch}
                onChange={(value) => set('branch', value)}
                options={[
                  { value: 'all', label: 'All branches' },
                  ...data.branches.map((branch) => ({ value: branch, label: branch })),
                ]}
              />
              <SelectField
                label="Membership"
                value={query.status}
                onChange={(value) => set('status', value as MembersQuery['status'])}
                options={[
                  { value: 'all', label: 'All statuses' },
                  ...STATUS_ORDER.filter((status) => statusCounts.has(status)).map((status) => ({
                    value: status,
                    label: `${STATUS_LABELS[status]} (${statusCounts.get(status)})`,
                  })),
                ]}
              />
              <SelectField
                label="Check-in activity"
                value={query.activity}
                onChange={(value) => set('activity', value as MembersQuery['activity'])}
                options={[
                  { value: 'all', label: 'Any activity' },
                  ...ACTIVITY_ORDER.filter((activity) => activityCounts.has(activity)).map(
                    (activity) => ({
                      value: activity,
                      label: `${ACTIVITY_LABELS[activity]} (${activityCounts.get(activity)})`,
                    })
                  ),
                ]}
              />
              <button
                type="button"
                onClick={reset}
                disabled={!filtered}
                className={`${quietButton} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                Reset filters
              </button>
            </div>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-white" aria-live="polite">
              {filtered ? (
                <>
                  Showing {visible.length} of {total} members
                </>
              ) : (
                <>
                  All Members <span className="text-white/60">({total})</span>
                </>
              )}
            </p>
            <label className="flex items-center gap-2 text-xs text-white/60">
              Sort by
              <select
                value={query.sort}
                onChange={(event) => set('sort', event.target.value as MemberSort)}
                className={`${field} h-9 px-2.5 text-xs`}
              >
                {(Object.keys(SORT_LABELS) as MemberSort[]).map((sort) => (
                  <option key={sort} value={sort} className="bg-zinc-900">
                    {SORT_LABELS[sort]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {visible.length === 0 ? (
            <section className={`${glassPanel} px-6 py-12 text-center`}>
              <p className="text-sm font-semibold text-white">
                No members found matching your search.
              </p>
              <button type="button" onClick={reset} className={`${quietButton} mt-4`}>
                <CloseIcon className="size-4" />
                Clear search and filters
              </button>
            </section>
          ) : (
            <MembersTable
              locale={locale}
              members={visible}
              inactivityDays={inactivityDays}
              onOpenMember={(member) => setOpenMemberId(member.id)}
            />
          )}
        </>
      )}
      {openMember && (
        <MemberDetailsModal
          member={openMember}
          inactivityDays={inactivityDays}
          onClose={() => setOpenMemberId(null)}
        />
      )}
    </div>
  );
}
