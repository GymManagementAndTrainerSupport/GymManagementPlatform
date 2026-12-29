'use client';

import { useId, useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { MEMBERSHIP_STATUS_META } from '@/shared/layout/portal/portal-status-pill';
import {
  portalField,
  portalGlassPanel,
  portalPageTitle,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalPagination, PortalSelectField } from '@/shared/layout/portal/portal-table-parts';
import { CloseIcon, SearchIcon, UserPlusIcon, UsersIcon } from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import {
  applyDeskMembersQuery,
  countDeskMembersByStatus,
  DEFAULT_DESK_MEMBERS_QUERY,
  DESK_MEMBERS_PAGE_SIZE,
  DESK_STATUS_ORDER,
  isDeskMembersFiltered,
  paginateDeskMembers,
} from '../lib/desk-members-query';
import type {
  DeskMemberRecord,
  DeskMemberSort,
  DeskMembersData,
  DeskMembersQuery,
} from '../types/desk-members.types';
import { DeskMemberDetailsModal } from './desk-member-details-modal';
import {
  DeskMemberRegistrationFullPage,
  DeskMemberRegistrationSidePanel,
} from './desk-member-registration-form';
import { DeskMembersTable } from './desk-members-table';

const SORT_LABELS: Record<DeskMemberSort, string> = {
  name: 'Name (A–Z)',
  'expiry-soonest': 'Expiry (soonest)',
  code: 'Member code',
};

/**
 * Searchable, filterable, paginated front-desk member lookup for Receptionist Portal.
 */
export function DeskMembersExplorer({ locale, data }: { locale: Locale; data: DeskMembersData }) {
  const searchId = useId();
  const panelId = useId();
  const isDesktop = useMediaQuery('(min-width: 48rem)');
  const [syncedMembers, setSyncedMembers] = useState(data.members);
  const [members, setMembers] = useState<DeskMemberRecord[]>(data.members);
  const [query, setQuery] = useState<DeskMembersQuery>(DEFAULT_DESK_MEMBERS_QUERY);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);

  if (syncedMembers !== data.members) {
    setSyncedMembers(data.members);
    setMembers(data.members);
  }

  const total = members.length;
  const branches = useMemo(
    () => [...new Set(members.map((member) => member.branchName))].sort(),
    [members]
  );
  const openMember = members.find((member) => member.id === openMemberId) ?? null;

  const matching = useMemo(() => applyDeskMembersQuery(members, query), [members, query]);
  const paged = useMemo(
    () => paginateDeskMembers(matching, query.page, DESK_MEMBERS_PAGE_SIZE),
    [matching, query.page]
  );
  const statusCounts = useMemo(() => countDeskMembersByStatus(members), [members]);

  const updateFilter = <K extends keyof Omit<DeskMembersQuery, 'page'>>(
    key: K,
    value: DeskMembersQuery[K]
  ) => setQuery((current) => ({ ...current, [key]: value, page: 1 }));

  const activeFilters = [query.status, query.branch].filter((v) => v !== 'all').length;
  const filtered = isDeskMembersFiltered(query);
  const reset = () =>
    setQuery((current) => ({ ...DEFAULT_DESK_MEMBERS_QUERY, sort: current.sort }));

  const openRegistration = () => {
    setOpenMemberId(null);
    setRegisterOpen(true);
    if (!isDesktop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const handleMemberRegistered = (created: DeskMemberRecord) => {
    setMembers((current) => [created, ...current.filter((item) => item.id !== created.id)]);
    setQuery((current) => ({ ...current, page: 1 }));
  };

  if (registerOpen && !isDesktop) {
    return (
      <DeskMemberRegistrationFullPage
        locale={locale}
        branchOptions={data.branchOptions}
        planOptions={data.planOptions}
        trainerOptions={data.trainerOptions}
        onMemberRegistered={handleMemberRegistered}
        onClose={() => setRegisterOpen(false)}
      />
    );
  }

  return (
    <div className="py-1 sm:py-2">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={portalPageTitle}>Members</h2>
          <p className="mt-1 text-sm text-white/80">
            Search members by name, phone number, or member code to verify membership status.
          </p>
        </div>

        <button
          type="button"
          onClick={openRegistration}
          className={`${portalPrimaryButton} w-full sm:w-auto`}
        >
          <UserPlusIcon className="size-4" />
          Register Member
        </button>
      </div>

      {total === 0 ? (
        <section className={`${portalGlassPanel} px-6 py-14 text-center`}>
          <span className="mx-auto grid size-11 place-items-center border border-white/20 bg-white/10">
            <UsersIcon className="size-5 text-white/80" />
          </span>
          <h3 className="font-heading mt-4 text-xl font-semibold tracking-[0.02em] uppercase">
            No Members Found
          </h3>
          <p className="mt-1 text-sm text-white/70">
            Register your first walk-in member to get started.
          </p>
          <button
            type="button"
            onClick={openRegistration}
            className={`${portalPrimaryButton} mt-5`}
          >
            <UserPlusIcon className="size-4" />
            Register Member
          </button>
        </section>
      ) : (
        <>
          <div className="mb-4 flex gap-2 lg:max-w-lg">
            <div className="relative min-w-0 flex-1">
              <label htmlFor={searchId} className="sr-only">
                Search members by name, phone number, or member code
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
              />
              <input
                id={searchId}
                type="search"
                value={query.search}
                onChange={(event) => updateFilter('search', event.target.value)}
                placeholder="Search name, phone, or member code"
                autoComplete="off"
                className={`${portalField} w-full pr-3 pl-9`}
              />
            </div>
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls={panelId}
              onClick={() => setFiltersOpen((open) => !open)}
              className={`${portalQuietButton} ${filtersOpen || activeFilters > 0 ? 'border-brand-400/60' : ''}`}
            >
              Filters
              {activeFilters > 0 && (
                <span className="bg-brand-400 grid min-w-5 place-items-center px-1 text-[11px] font-bold text-black">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>
          {filtersOpen && (
            <div
              id={panelId}
              className={`${portalGlassPanel} mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[repeat(2,minmax(0,1fr))_auto] lg:items-end`}
            >
              <PortalSelectField
                label="Membership Status"
                value={query.status}
                onChange={(value) => updateFilter('status', value as DeskMembersQuery['status'])}
                options={[
                  { value: 'all', label: 'All statuses' },
                  ...DESK_STATUS_ORDER.filter((status) => statusCounts.has(status)).map(
                    (status) => ({
                      value: status,
                      label: `${MEMBERSHIP_STATUS_META[status].label} (${statusCounts.get(status)})`,
                    })
                  ),
                ]}
              />

              <PortalSelectField
                label="Home Branch"
                value={query.branch}
                onChange={(value) => updateFilter('branch', value)}
                options={[
                  { value: 'all', label: 'All branches' },
                  ...branches.map((branch) => ({ value: branch, label: branch })),
                ]}
              />

              <button
                type="button"
                onClick={reset}
                disabled={!filtered}
                className={`${portalQuietButton} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                Reset filters
              </button>
            </div>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-white" aria-live="polite">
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
            <label className="flex items-center gap-2 text-xs text-white/60">
              Sort by
              <select
                value={query.sort}
                onChange={(event) => updateFilter('sort', event.target.value as DeskMemberSort)}
                className={`${portalField} h-9 px-2.5 text-xs`}
              >
                {(Object.keys(SORT_LABELS) as DeskMemberSort[]).map((sort) => (
                  <option key={sort} value={sort} className="bg-zinc-900">
                    {SORT_LABELS[sort]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {matching.length === 0 ? (
            <section className={`${portalGlassPanel} px-6 py-12 text-center`}>
              <p className="text-sm font-semibold text-white">
                No members found matching your search or filter.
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
        <DeskMemberDetailsModal
          locale={locale}
          member={openMember}
          onClose={() => setOpenMemberId(null)}
        />
      )}

      {registerOpen && isDesktop && (
        <DeskMemberRegistrationSidePanel
          locale={locale}
          branchOptions={data.branchOptions}
          planOptions={data.planOptions}
          trainerOptions={data.trainerOptions}
          onMemberRegistered={handleMemberRegistered}
          onClose={() => setRegisterOpen(false)}
        />
      )}
    </div>
  );
}
