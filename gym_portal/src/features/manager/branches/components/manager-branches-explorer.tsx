'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
} from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CloseIcon, PlusIcon } from '@/shared/ui/icons';
import { PortalSearchField } from '@/shared/ui/portal-search-field';
import { setManagerBranchStatusAction } from '../actions';
import {
  canAddAnotherBranch,
  countAvailableFacilities,
  filterBranches,
  getBranchOpeningStatus,
} from '../lib/manager-branches-rules';
import type {
  BranchPackageLimit,
  ManagerBranchRecord,
  ManagerBranchStatus,
  ManagerBranchesData,
} from '../types/manager-branches.types';
import { BranchDetailsModal } from './branch-details-modal';
import { BranchFormPanel } from './branch-form-panel';

/**
 * Manager Branches & Facilities explorer showing branch package usage against the limit,
 * searchable/filterable branch cards, inline section editing modal, and side-panel form.
 */
export function ManagerBranchesExplorer({
  locale,
  data,
}: {
  locale: Locale;
  data: ManagerBranchesData;
}) {
  const [syncedData, setSyncedData] = useState(data);
  const [branches, setBranches] = useState<ManagerBranchRecord[]>(data.branches);
  const [packageLimit, setPackageLimit] = useState<BranchPackageLimit>(data.packageLimit);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ManagerBranchStatus>('all');
  const [openBranchId, setOpenBranchId] = useState<string | null>(null);
  const [formState, setFormState] = useState<{
    open: boolean;
    editing: ManagerBranchRecord | null;
  }>({ open: false, editing: null });
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (syncedData !== data) {
    setSyncedData(data);
    setBranches(data.branches);
    setPackageLimit(data.packageLimit);
  }

  const canAdd = canAddAnotherBranch(packageLimit);
  const matching = useMemo(
    () => filterBranches(branches, search, statusFilter),
    [branches, search, statusFilter]
  );
  const openBranch = branches.find((branch) => branch.id === openBranchId) ?? null;
  const referenceDate = new Date(data.generatedAt);

  const handleSaved = (
    saved: ManagerBranchRecord,
    nextLimit: BranchPackageLimit,
    isEdit: boolean
  ) => {
    setBranches((current) =>
      isEdit ? current.map((item) => (item.id === saved.id ? saved : item)) : [...current, saved]
    );
    setPackageLimit(nextLimit);
    setFormState({ open: false, editing: null });
    setErrorBanner(null);
    setNotice(isEdit ? `Updated ${saved.name}.` : `Added branch "${saved.name}".`);
  };

  const handleQuickToggleStatus = (branch: ManagerBranchRecord) => {
    setErrorBanner(null);
    const nextStatus: ManagerBranchStatus = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    startTransition(async () => {
      const result = await setManagerBranchStatusAction(locale, branch.id, nextStatus);
      if (!result.ok) {
        setErrorBanner(result.message);
        return;
      }
      setBranches((current) =>
        current.map((item) => (item.id === result.branch.id ? result.branch : item))
      );
      setPackageLimit(result.packageLimit);
      setNotice(
        nextStatus === 'INACTIVE'
          ? `${result.branch.name} deactivated. Historical records remain preserved.`
          : `${result.branch.name} reactivated.`
      );
    });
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

      {errorBanner && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="text-rose-200/75 hover:text-white"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </div>
      )}

      {/* Package Limit Bar + Add Branch Action */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="border border-white/20 bg-black/35 px-3 py-1.5 font-semibold text-white tabular-nums">
            {packageLimit.currentBranchesCount} of {packageLimit.maxBranches} branches
          </span>
          <span className="text-white/60">{packageLimit.packageName}</span>
          {!canAdd && (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <AlertCircleIcon className="size-3.5 shrink-0" />
              Limit reached — Owner may need to upgrade the Platform Subscription Package.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canAdd}
          title={
            canAdd
              ? 'Add a new branch'
              : `Branch limit reached (${packageLimit.currentBranchesCount} of ${packageLimit.maxBranches}). Owner must upgrade the Platform Subscription Package.`
          }
          onClick={() => {
            setOpenBranchId(null);
            setFormState({ open: true, editing: null });
          }}
          className={`${portalPrimaryButton} w-full sm:w-auto`}
        >
          <PlusIcon className="size-4" />
          Add Branch
        </button>
      </div>

      {/* Search + Status Filter */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <PortalSearchField
          label="Search branches by name or location"
          value={search}
          onChange={setSearch}
          placeholder="Search branch name or location"
          className="w-full sm:max-w-sm"
        />

        <select
          aria-label="Filter by branch status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ManagerBranchStatus)}
          className={`${portalField} px-3 sm:w-40`}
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

      {matching.length === 0 ? (
        <section className={`${portalGlassPanel} px-6 py-12 text-center`}>
          <p className="text-sm font-semibold text-white">
            No branches match your search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center gap-1.5 border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10"
          >
            <CloseIcon className="size-3.5" />
            Clear filters
          </button>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matching.map((branch) => {
            const isActive = branch.status === 'ACTIVE';
            const openingStatus = getBranchOpeningStatus(branch, referenceDate);
            const availableFacilities = countAvailableFacilities(branch.facilities);

            return (
              <article
                key={branch.id}
                onClick={() => setOpenBranchId(branch.id)}
                className={`${portalGlassPanel} hover:border-brand-400/45 flex cursor-pointer flex-col justify-between p-5 motion-safe:transition-colors`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">{branch.name}</h3>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs whitespace-nowrap text-white/80">
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${
                          openingStatus === 'OPEN'
                            ? 'bg-brand-400'
                            : openingStatus === 'CLOSED'
                              ? 'bg-amber-400'
                              : 'bg-red-500'
                        }`}
                      />
                      <span>
                        {openingStatus === 'OPEN'
                          ? 'Open'
                          : openingStatus === 'CLOSED'
                            ? 'Closed'
                            : 'Inactive'}
                      </span>
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs text-white/75">{branch.address}</p>
                  <p className="text-xs text-white/55">{branch.locationLabel}</p>

                  <dl className="mt-3.5 space-y-1.5 border-t border-white/10 pt-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-white/50">Phone</dt>
                      <dd className="font-mono text-white/85">{branch.phone}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-white/50">Facilities</dt>
                      <dd className="text-white/85 tabular-nums">
                        {branch.facilities.length} total ({availableFacilities} available)
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-white/50">Status</dt>
                      <dd className={isActive ? 'text-white/85' : 'text-white/50'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div
                  className="mt-4 grid grid-cols-3 gap-1.5 border-t border-white/10 pt-3"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setOpenBranchId(branch.id)}
                    className="inline-flex h-8 items-center justify-center border border-white/20 bg-black/30 px-2 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenBranchId(null);
                      setFormState({ open: true, editing: branch });
                    }}
                    className="inline-flex h-8 items-center justify-center border border-white/20 bg-black/30 px-2 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handleQuickToggleStatus(branch)}
                    className="inline-flex h-8 items-center justify-center border border-white/20 bg-black/30 px-2 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 disabled:opacity-40"
                  >
                    {isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {openBranch && (
        <BranchDetailsModal
          key={openBranch.id}
          locale={locale}
          branch={openBranch}
          presets={data.facilityPresets}
          referenceDateIso={data.generatedAt}
          onClose={() => setOpenBranchId(null)}
          onEditFull={(branch) => {
            setOpenBranchId(null);
            setFormState({ open: true, editing: branch });
          }}
          onBranchUpdated={(updated, nextLimit, message) => {
            setBranches((current) =>
              current.map((item) => (item.id === updated.id ? updated : item))
            );
            setPackageLimit(nextLimit);
            setErrorBanner(null);
            setNotice(message);
          }}
        />
      )}

      {formState.open && (
        <BranchFormPanel
          locale={locale}
          editing={formState.editing}
          presets={data.facilityPresets}
          onClose={() => setFormState({ open: false, editing: null })}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
