'use client';

import { useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalPagination } from '@/shared/layout/portal/portal-table-parts';
import { paginate } from '@/shared/lib/paginate';
import { CloseIcon, PlusIcon, UsersIcon } from '@/shared/ui/icons';
import { PortalSearchField } from '@/shared/ui/portal-search-field';
import {
  DEFAULT_STAFF_QUERY,
  STAFF_PAGE_SIZE,
  filterAndSortStaff,
  isStaffFiltered,
  resolveInitialRoleFilter,
} from '../lib/manager-staff-rules';
import type {
  ManagerStaffData,
  ManagerStaffQuery,
  StaffAccountStatus,
  StaffMemberRecord,
  StaffRole,
} from '../types/manager-staff.types';
import { ManagerStaffDetailsModal } from './manager-staff-details-modal';
import { ManagerStaffFormPanel } from './manager-staff-form-panel';
import { ManagerStaffTable } from './manager-staff-table';

const ROLE_TABS: ReadonlyArray<{ value: 'all' | StaffRole; label: string }> = [
  { value: 'all', label: 'All Staff' },
  { value: 'RECEPTIONIST', label: 'Receptionists' },
  { value: 'TRAINER', label: 'Trainers' },
];

/**
 * Manager Staff & Trainers explorer for managing operational Receptionist and Trainer accounts.
 * Starts directly with role switcher tabs and controls (no duplicate page headline).
 */
export function ManagerStaffExplorer({
  locale,
  data,
  initialTab,
}: {
  locale: Locale;
  data: ManagerStaffData;
  initialTab?: string;
}) {
  const [syncedStaff, setSyncedStaff] = useState(data.staff);
  const [staff, setStaff] = useState<StaffMemberRecord[]>(data.staff);
  const [query, setQuery] = useState<ManagerStaffQuery>({
    ...DEFAULT_STAFF_QUERY,
    role: resolveInitialRoleFilter(initialTab),
  });
  const [openStaffId, setOpenStaffId] = useState<string | null>(null);
  const [formState, setFormState] = useState<{
    open: boolean;
    editing: StaffMemberRecord | null;
  }>({ open: false, editing: null });
  const [notice, setNotice] = useState<string | null>(null);

  if (syncedStaff !== data.staff) {
    setSyncedStaff(data.staff);
    setStaff(data.staff);
  }

  const counts = useMemo(() => {
    let receptionists = 0;
    let trainers = 0;
    for (const member of staff) {
      if (member.role === 'RECEPTIONIST') receptionists += 1;
      else trainers += 1;
    }
    return { all: staff.length, RECEPTIONIST: receptionists, TRAINER: trainers };
  }, [staff]);

  const matching = useMemo(() => filterAndSortStaff(staff, query), [staff, query]);
  const paged = useMemo(
    () => paginate(matching, query.page, STAFF_PAGE_SIZE),
    [matching, query.page]
  );

  const openMember = staff.find((member) => member.id === openStaffId) ?? null;
  const filtered = isStaffFiltered(query);

  const updateFilter = <K extends keyof Omit<ManagerStaffQuery, 'page'>>(
    key: K,
    value: ManagerStaffQuery[K]
  ) => setQuery((current) => ({ ...current, [key]: value, page: 1 }));

  const resetFilters = () => setQuery(DEFAULT_STAFF_QUERY);

  const handleSaved = (saved: StaffMemberRecord, isEdit: boolean) => {
    setStaff((current) =>
      isEdit ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current]
    );
    setFormState({ open: false, editing: null });
    if (isEdit) {
      setOpenStaffId(saved.id);
      setNotice(`Updated ${saved.fullName}'s account.`);
    } else {
      setQuery((current) => ({ ...current, page: 1 }));
      setNotice(
        `Added ${saved.fullName} as ${saved.role === 'TRAINER' ? 'Trainer' : 'Receptionist'}.`
      );
    }
  };

  const handleMemberUpdated = (updated: StaffMemberRecord, message: string) => {
    setStaff((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setNotice(message);
  };

  const openAddForm = () => {
    setOpenStaffId(null);
    setFormState({ open: true, editing: null });
  };

  const openEditForm = (member: StaffMemberRecord) => {
    setOpenStaffId(null);
    setFormState({ open: true, editing: member });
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

      {/* Role Switcher Tabs + Add Staff Action */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by staff role">
          {ROLE_TABS.map((tab) => {
            const active = query.role === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateFilter('role', tab.value)}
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
                  {counts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className={`${portalPrimaryButton} w-full sm:w-auto`}
        >
          <PlusIcon className="size-4" />
          Add Staff
        </button>
      </div>

      {staff.length === 0 ? (
        <section className={`${portalGlassPanel} px-6 py-14 text-center`}>
          <span className="mx-auto grid size-11 place-items-center border border-white/20 bg-white/10">
            <UsersIcon className="size-5 text-white/80" />
          </span>
          <h3 className="font-heading mt-4 text-xl font-semibold tracking-[0.02em] uppercase">
            No Staff Added Yet
          </h3>
          <p className="mt-1 text-sm text-white/70">
            Add receptionists and trainers to manage branch access and profiles.
          </p>
          <button type="button" onClick={openAddForm} className={`${portalPrimaryButton} mt-5`}>
            <PlusIcon className="size-4" />
            Add Staff
          </button>
        </section>
      ) : (
        <>
          {/* Search + Branch & Status Filters */}
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <PortalSearchField
              label="Search staff by name, email, or phone number"
              value={query.search}
              onChange={(value) => updateFilter('search', value)}
              placeholder="Search name, email, or phone"
              className="w-full sm:max-w-sm"
            />

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by branch"
                value={query.branchId}
                onChange={(event) => updateFilter('branchId', event.target.value)}
                className={`${portalField} px-3`}
              >
                <option value="all" className="bg-zinc-900">
                  All branches
                </option>
                {data.branches.map((branch) => (
                  <option key={branch.id} value={branch.id} className="bg-zinc-900">
                    {branch.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by account status"
                value={query.status}
                onChange={(event) =>
                  updateFilter('status', event.target.value as 'all' | StaffAccountStatus)
                }
                className={`${portalField} px-3`}
              >
                <option value="all" className="bg-zinc-900">
                  All statuses
                </option>
                <option value="ACTIVE" className="bg-zinc-900">
                  Active
                </option>
                <option value="INACTIVE" className="bg-zinc-900">
                  Inactive
                </option>
              </select>
            </div>
          </div>

          <p className="mb-3 text-sm font-semibold text-white" aria-live="polite">
            {filtered ? (
              <>
                Showing {matching.length} of {staff.length} staff accounts
              </>
            ) : (
              <>
                All Staff <span className="text-white/60">({staff.length})</span>
              </>
            )}
          </p>

          {matching.length === 0 ? (
            <section className={`${portalGlassPanel} px-6 py-12 text-center`}>
              <p className="text-sm font-semibold text-white">
                No staff accounts match your search or filters.
              </p>
              <button type="button" onClick={resetFilters} className={`${portalQuietButton} mt-4`}>
                <CloseIcon className="size-4" />
                Clear search and filters
              </button>
            </section>
          ) : (
            <>
              <ManagerStaffTable
                staff={paged.items}
                onSelectStaff={(member) => setOpenStaffId(member.id)}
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
        <ManagerStaffDetailsModal
          locale={locale}
          member={openMember}
          onClose={() => setOpenStaffId(null)}
          onEdit={openEditForm}
          onMemberUpdated={handleMemberUpdated}
        />
      )}

      {formState.open && (
        <ManagerStaffFormPanel
          locale={locale}
          branches={data.branches}
          editing={formState.editing}
          defaultRole={query.role === 'TRAINER' ? 'TRAINER' : 'RECEPTIONIST'}
          onClose={() => setFormState({ open: false, editing: null })}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
