'use client';

import { useId, useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon, PlusIcon, SearchIcon } from '@/shared/ui/icons';
import {
  addDeskLockerAction,
  assignDeskLockerAction,
  changeDeskLockerAction,
  completeReservedLockerAction,
  releaseDeskLockerAction,
  renewDeskLockerAction,
  updateDeskLockerAction,
} from '../actions';
import { countLockersByFilter, filterLockers } from '../lib/desk-lockers-rules';
import type {
  AddDeskLockerInput,
  AssignDeskLockerInput,
  ChangeDeskLockerInput,
  CompleteReservedLockerInput,
  DeskLockerActionResult,
  DeskLockerAssignmentRecord,
  DeskLockerFilter,
  DeskLockerPaymentRecord,
  DeskLockerRecord,
  DeskLockersPageData,
  ReleaseDeskLockerInput,
  RenewDeskLockerInput,
  UpdateDeskLockerInput,
} from '../types/desk-lockers.types';
import { AddLockerModal } from './add-locker-modal';
import { LockerDetailModal } from './locker-detail-modal';
import { LockerWallGrid } from './locker-wall-grid';

const FILTER_TABS: ReadonlyArray<{ value: DeskLockerFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'OCCUPIED', label: 'Occupied' },
  { value: 'RESERVED', label: 'Reserved' },
];

export function DeskLockersWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: DeskLockersPageData;
}) {
  const searchId = useId();
  const [syncedData, setSyncedData] = useState(initialData);
  const [lockers, setLockers] = useState<DeskLockerRecord[]>(initialData.lockers);
  const [assignmentHistory, setAssignmentHistory] = useState<DeskLockerAssignmentRecord[]>(
    initialData.assignmentHistory
  );
  const [paymentHistory, setPaymentHistory] = useState<DeskLockerPaymentRecord[]>(
    initialData.paymentHistory
  );

  if (syncedData !== initialData) {
    setSyncedData(initialData);
    setLockers(initialData.lockers);
    setAssignmentHistory(initialData.assignmentHistory);
    setPaymentHistory(initialData.paymentHistory);
  }

  const [filter, setFilter] = useState<DeskLockerFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selectedLockerId, setSelectedLockerId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isBusy, startTransition] = useTransition();

  const counts = useMemo(() => countLockersByFilter(lockers), [lockers]);
  const visibleLockers = useMemo(
    () => filterLockers(lockers, filter, search),
    [lockers, filter, search]
  );

  const selectedLocker = useMemo(
    () => (selectedLockerId ? (lockers.find((l) => l.id === selectedLockerId) ?? null) : null),
    [lockers, selectedLockerId]
  );

  const handleActionResult = (
    res: DeskLockerActionResult,
    options?: { selectReturned?: boolean; closeAdd?: boolean }
  ) => {
    if (!res.ok) {
      setActionError(res.message);
      return;
    }
    setLockers(res.lockers);
    setAssignmentHistory(res.assignmentHistory);
    setPaymentHistory(res.paymentHistory);
    setStatusNotice(res.message);
    setActionError(null);
    if (options?.closeAdd) {
      setAddModalOpen(false);
    }
    if (options?.selectReturned) {
      setSelectedLockerId(res.locker.id);
    }
  };

  const runAction = (
    fn: () => Promise<DeskLockerActionResult>,
    options?: { selectReturned?: boolean; closeAdd?: boolean }
  ) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await fn();
        handleActionResult(res, options);
      } catch {
        setActionError('Unable to complete locker operation right now. Please try again.');
      }
    });
  };

  return (
    <div className="space-y-5 py-1 sm:py-2">
      {/* Branch Context & Add Locker Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/80">
          {initialData.branch.name} ·{' '}
          <span className="font-mono font-semibold text-white tabular-nums">{lockers.length}</span>{' '}
          lockers
        </p>

        <button
          type="button"
          onClick={() => {
            setActionError(null);
            setAddModalOpen(true);
          }}
          className={`${portalPrimaryButton} shrink-0 self-start sm:self-auto`}
        >
          <PlusIcon className="size-4" />
          Add Locker
        </button>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 flex items-center justify-between gap-3 border px-3.5 py-2.5 text-xs text-white"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Dismiss message"
            className="text-white/60 hover:text-white"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div role="group" aria-label="Filter lockers by status" className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.value)}
                className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-medium transition-colors focus-visible:outline-2 ${
                  active
                    ? 'border-brand-400/60 bg-brand-400/15 text-brand-300'
                    : 'border-white/15 bg-black/45 text-white/75 hover:border-white/30 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-white/50 tabular-nums">{counts[tab.value]}</span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-0 lg:w-80">
          <label htmlFor={searchId} className="sr-only">
            Search lockers by number, member name, or member code
          </label>
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/50"
          />
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search locker or member"
            autoComplete="off"
            className={`${portalField} w-full !rounded-full pr-4 pl-10`}
          />
        </div>
      </div>

      {/* Physical Locker Wall */}
      {visibleLockers.length === 0 ? (
        <div className={`${portalGlassPanel} px-6 py-12 text-center`}>
          <p className="text-sm font-semibold text-white">
            No lockers match your current filter or search.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('ALL');
              setSearch('');
            }}
            className={`${portalQuietButton} mt-4`}
          >
            <CloseIcon className="size-4" />
            Show All Lockers
          </button>
        </div>
      ) : (
        <LockerWallGrid
          lockers={visibleLockers}
          todayDate={initialData.todayDate}
          onSelectLocker={(locker) => {
            setActionError(null);
            setSelectedLockerId(locker.id);
          }}
        />
      )}

      {/* Locker Detail & Workflows Modal */}
      <LockerDetailModal
        open={selectedLocker !== null}
        locale={locale}
        todayDate={initialData.todayDate}
        locker={selectedLocker}
        allLockers={lockers}
        members={initialData.members}
        rentalPlans={initialData.rentalPlans}
        assignmentHistory={assignmentHistory}
        paymentHistory={paymentHistory}
        isBusy={isBusy}
        serverError={actionError}
        onAssign={(input: AssignDeskLockerInput) =>
          runAction(() => assignDeskLockerAction({ locale, ...input }))
        }
        onCompleteReservation={(input: CompleteReservedLockerInput) =>
          runAction(() => completeReservedLockerAction({ locale, ...input }))
        }
        onChangeLocker={(input: ChangeDeskLockerInput) =>
          runAction(() => changeDeskLockerAction({ locale, ...input }), { selectReturned: true })
        }
        onRenewLocker={(input: RenewDeskLockerInput) =>
          runAction(() => renewDeskLockerAction({ locale, ...input }))
        }
        onReleaseLocker={(input: ReleaseDeskLockerInput) =>
          runAction(() => releaseDeskLockerAction({ locale, ...input }))
        }
        onUpdateLocker={(input: UpdateDeskLockerInput) =>
          runAction(() => updateDeskLockerAction({ locale, ...input }))
        }
        onClose={() => {
          setSelectedLockerId(null);
          setActionError(null);
        }}
      />

      {/* Add Locker Modal */}
      <AddLockerModal
        open={addModalOpen}
        branchId={initialData.branch.id}
        branchName={initialData.branch.name}
        existingLockers={lockers}
        isBusy={isBusy}
        serverError={actionError}
        onSubmit={(input: AddDeskLockerInput) =>
          runAction(() => addDeskLockerAction({ locale, ...input }), { closeAdd: true })
        }
        onClose={() => {
          setAddModalOpen(false);
          setActionError(null);
        }}
      />
    </div>
  );
}
