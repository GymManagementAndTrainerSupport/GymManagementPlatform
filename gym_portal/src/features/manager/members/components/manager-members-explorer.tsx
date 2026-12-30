'use client';

import { useMemo, useState } from 'react';
import { DeskMembersTable } from '@/features/desk/members/components/desk-members-table';
import {
  applyDeskMembersQuery,
  countDeskMembersByStatus,
  DEFAULT_DESK_MEMBERS_QUERY,
  DESK_MEMBERS_PAGE_SIZE,
  isDeskMembersFiltered,
  paginateDeskMembers,
} from '@/features/desk/members/lib/desk-members-query';
import type {
  DeskMemberSort,
  DeskMembersQuery,
} from '@/features/desk/members/types/desk-members.types';
import type { Locale } from '@/shared/i18n/config';
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import {
  portalField,
  portalGlassPanel,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalPagination } from '@/shared/layout/portal/portal-table-parts';
import { CloseIcon, UsersIcon } from '@/shared/ui/icons';
import { PortalSearchField } from '@/shared/ui/portal-search-field';
import { resolveInitialStatusFilter } from '../lib/manager-members-rules';
import type { ManagerMemberRecord, ManagerMembersData } from '../types/manager-members.types';
import { ManagerMemberDetailsModal } from './manager-member-details-modal';

const STATUS_TABS: ReadonlyArray<{ value: 'all' | SharedMembershipStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'EXPIRING_SOON', label: 'Expiring soon' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const SORT_LABELS: Record<DeskMemberSort, string> = {
  name: 'Name (A–Z)',
  'expiry-soonest': 'Expiry (soonest)',
  code: 'Member code',
};

/**
 * Manager Members oversight view reusing the shared member table, search, query helpers,
 * and pagination from the Receptionist Members feature without duplicating registration or sales.
 */
export function ManagerMembersExplorer({
  locale,
  data,
  initialTab,
}: {
  locale: Locale;
  data: ManagerMembersData;
  initialTab?: string;
}) {
  const [syncedMembers, setSyncedMembers] = useState(data.members);
  const [members, setMembers] = useState<ManagerMemberRecord[]>(data.members);
  const [query, setQuery] = useState<DeskMembersQuery>({
    ...DEFAULT_DESK_MEMBERS_QUERY,
    status: resolveInitialStatusFilter(initialTab),
  });
  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (syncedMembers !== data.members) {
    setSyncedMembers(data.members);
    setMembers(data.members);
  }

  const total = members.length;
  const statusCounts = useMemo(() => countDeskMembersByStatus(members), [members]);
  const matching = useMemo(
    () => applyDeskMembersQuery(members, query) as ManagerMemberRecord[],
    [members, query]
  );
  const paged = useMemo(
    () => paginateDeskMembers(matching, query.page, DESK_MEMBERS_PAGE_SIZE),
    [matching, query.page]
  );

  const openMember = members.find((member) => member.id === openMemberId) ?? null;
  const filtered = isDeskMembersFiltered(query);

  const updateFilter = <K extends keyof Omit<DeskMembersQuery, 'page'>>(
    key: K,
    value: DeskMembersQuery[K]
  ) => setQuery((current) => ({ ...current, [key]: value, page: 1 }));

  const reset = () =>
    setQuery((current) => ({ ...DEFAULT_DESK_MEMBERS_QUERY, sort: current.sort }));

  const handleMemberUpdated = (updated: ManagerMemberRecord, message: string) => {
    setMembers((current) => current.map((member) => (member.id === updated.id ? updated : member)));
    setNotice(message);
  };

  return (
    <div className="py-1 sm:py-2">
      {notice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 text-brand-200 mb-4 flex items-center justify-between gap-3 border px-4 py-2.5 text-xs font-medium"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-brand-200/75 hover:text-white"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </div>
      )}

      {total === 0 ? (
        <section className={`${portalGlassPanel} px-6 py-14 text-center`}>
          <span className="mx-auto grid size-11 place-items-center border border-white/20 bg-white/10">
            <UsersIcon className="size-5 text-white/80" />
          </span>
          <h3 className="font-heading mt-4 text-xl font-semibold tracking-[0.02em] uppercase">
            No Members Found
          </h3>
          <p className="mt-1 text-sm text-white/70">
            Members registered at the front desk will appear here for oversight.
          </p>
        </section>
      ) : (
        <>
          {/* Status filter tabs + Search + Branch selector */}
          <div className="mb-4 flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              {STATUS_TABS.map((tab) => {
                const active = query.status === tab.value;
                const count = tab.value === 'all' ? total : (statusCounts.get(tab.value) ?? 0);
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateFilter('status', tab.value)}
                    className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 motion-safe:transition-colors ${
                      active
                        ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                        : 'border-white/20 bg-black/30 text-white/75 hover:border-white/35 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={
                        active ? 'text-brand-300/80 tabular-nums' : 'text-white/50 tabular-nums'
                      }
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <PortalSearchField
                label="Search members by name, code, phone, or email"
                value={query.search}
                onChange={(value) => updateFilter('search', value)}
                placeholder="Search name, code, phone, or email"
                className="w-full sm:max-w-sm"
              />

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by branch"
                  value={query.branch}
                  onChange={(event) => updateFilter('branch', event.target.value)}
                  className={`${portalField} px-3`}
                >
                  <option value="all" className="bg-zinc-900">
                    All branches
                  </option>
                  {data.branches.map((branch) => (
                    <option key={branch} value={branch} className="bg-zinc-900">
                      {branch}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Sort members"
                  value={query.sort}
                  onChange={(event) => updateFilter('sort', event.target.value as DeskMemberSort)}
                  className={`${portalField} px-3`}
                >
                  {(Object.keys(SORT_LABELS) as DeskMemberSort[]).map((sort) => (
                    <option key={sort} value={sort} className="bg-zinc-900">
                      {SORT_LABELS[sort]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <p className="mb-3 text-sm font-semibold text-white" aria-live="polite">
            {filtered ? (
              <>
                Showing {matching.length} of {total} members
              </>
            ) : (
              <>
                All Members <span className="text-white/60">({total})</span>
              </>
            )}
          </p>

          {matching.length === 0 ? (
            <section className={`${portalGlassPanel} px-6 py-12 text-center`}>
              <p className="text-sm font-semibold text-white">
                No members match the selected search or filters.
              </p>
              <button type="button" onClick={reset} className={`${portalQuietButton} mt-4`}>
                <CloseIcon className="size-4" />
                Clear search and filters
              </button>
            </section>
          ) : (
            <>
              <DeskMembersTable
                members={paged.items}
                showBranchColumn
                showTrainerColumn
                onSelectMember={(member) => setOpenMemberId(member.id)}
              />
              <PortalPagination
                page={paged.page}
                totalPages={paged.totalPages}
                totalItems={paged.totalItems}
                pageSize={paged.pageSize}
                onPageChange={(nextPage) => setQuery((current) => ({ ...current, page: nextPage }))}
              />
            </>
          )}
        </>
      )}

      {openMember && (
        <ManagerMemberDetailsModal
          locale={locale}
          member={openMember}
          onClose={() => setOpenMemberId(null)}
          onMemberUpdated={handleMemberUpdated}
        />
      )}
    </div>
  );
}
