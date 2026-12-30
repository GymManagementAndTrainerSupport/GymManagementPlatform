'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import {
  buildWeeklyScheduleRows,
  getTodayWeekdayForBranch,
  toTelHref,
} from '@/features/desk/gym-info/lib/desk-gym-info-rules';
import type { Locale } from '@/shared/i18n/config';
import { portalPrimaryButton } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CloseIcon, PencilIcon } from '@/shared/ui/icons';
import {
  saveBranchFacilitiesAction,
  saveBranchOpeningHoursAction,
  setManagerBranchStatusAction,
} from '../actions';
import {
  countAvailableFacilities,
  draftToOpeningHours,
  facilitiesToDraft,
  getBranchOpeningStatus,
  openingHoursToDraft,
  validateWeeklyHoursDraft,
} from '../lib/manager-branches-rules';
import type {
  BranchPackageLimit,
  ManagerBranchRecord,
  ReusableFacilityPreset,
  SaveFacilityInput,
  WeeklyHoursDraft,
} from '../types/manager-branches.types';
import { BranchFacilitiesEditor } from './branch-facilities-editor';
import { BranchHoursEditor } from './branch-hours-editor';

const SECTION_HEADING = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

/**
 * Native <dialog> Branch Detail modal organized into clean sections with per-section inline
 * editing for Opening Hours and Facilities & Amenities, plus confirmed Activate/Deactivate.
 */
export function BranchDetailsModal({
  locale,
  branch,
  presets,
  referenceDateIso,
  onClose,
  onEditFull,
  onBranchUpdated,
}: {
  locale: Locale;
  branch: ManagerBranchRecord;
  presets: ReusableFacilityPreset[];
  referenceDateIso: string;
  onClose: () => void;
  onEditFull: (branch: ManagerBranchRecord) => void;
  onBranchUpdated: (
    updated: ManagerBranchRecord,
    packageLimit: BranchPackageLimit,
    notice: string
  ) => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [editingSection, setEditingSection] = useState<'none' | 'hours' | 'facilities'>('none');
  const [hoursDraft, setHoursDraft] = useState<WeeklyHoursDraft>(() =>
    openingHoursToDraft(branch.openingHours)
  );
  const [facilitiesDraft, setFacilitiesDraft] = useState<SaveFacilityInput[]>(() =>
    facilitiesToDraft(branch.facilities)
  );
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const isActive = branch.status === 'ACTIVE';
  const openingStatus = getBranchOpeningStatus(branch, new Date(referenceDateIso));
  const scheduleRows = buildWeeklyScheduleRows(branch.openingHours);
  const todayDay = getTodayWeekdayForBranch(branch.openingHours, new Date(referenceDateIso));
  const availableCount = countAvailableFacilities(branch.facilities);

  const handleSaveHours = () => {
    const error = validateWeeklyHoursDraft(hoursDraft);
    if (error) {
      setActionError(error);
      return;
    }
    setActionError(null);
    startTransition(async () => {
      const result = await saveBranchOpeningHoursAction(
        locale,
        branch.id,
        draftToOpeningHours(hoursDraft, branch.openingHours.timeZone)
      );
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setEditingSection('none');
      onBranchUpdated(
        result.branch,
        result.packageLimit,
        `Updated opening hours for ${result.branch.name}.`
      );
    });
  };

  const handleSaveFacilities = () => {
    if (facilitiesDraft.some((item) => item.name.trim().length === 0)) {
      setActionError('Each facility must have a name.');
      return;
    }
    setActionError(null);
    startTransition(async () => {
      const result = await saveBranchFacilitiesAction(locale, branch.id, facilitiesDraft);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setEditingSection('none');
      onBranchUpdated(
        result.branch,
        result.packageLimit,
        `Updated facilities for ${result.branch.name}.`
      );
    });
  };

  const handleToggleStatus = () => {
    setActionError(null);
    const nextStatus = isActive ? 'INACTIVE' : 'ACTIVE';
    startTransition(async () => {
      const result = await setManagerBranchStatusAction(locale, branch.id, nextStatus);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setConfirmToggle(false);
      onBranchUpdated(
        result.branch,
        result.packageLimit,
        nextStatus === 'INACTIVE'
          ? `${result.branch.name} deactivated. Historical records remain preserved.`
          : `${result.branch.name} is now active.`
      );
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="font-display border-t-brand-400 m-auto mb-0 flex max-h-[92dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:mb-auto sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:max-w-xl"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="min-w-0">
          <h2
            id={titleId}
            className="font-heading truncate text-2xl leading-tight font-semibold tracking-[0.02em] uppercase"
          >
            {branch.name}
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/65">
            <span className="inline-flex items-center gap-1.5">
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
              {openingStatus === 'OPEN'
                ? 'Open now'
                : openingStatus === 'CLOSED'
                  ? 'Closed now'
                  : 'Inactive'}
            </span>
            <span>· {branch.locationLabel}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close branch details"
          className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {actionError && (
          <p
            role="alert"
            className="border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            {actionError}
          </p>
        )}

        {confirmToggle && (
          <div className="space-y-2.5 border border-rose-400/35 bg-rose-500/10 p-3.5">
            <div className="flex items-start gap-2 text-xs">
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
              <p className="text-white/85">
                {isActive
                  ? `Deactivate ${branch.name}? Historical attendance, membership, and transaction records will not be deleted.`
                  : `Reactivate ${branch.name} for member access and operations?`}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmToggle(false)}
                className="inline-flex h-8 items-center border border-white/20 bg-black/30 px-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleToggleStatus}
                className={`inline-flex h-8 items-center px-3 text-xs font-semibold disabled:opacity-50 ${
                  isActive
                    ? 'bg-rose-500 text-white hover:bg-rose-400'
                    : 'bg-brand-400 hover:bg-brand-300 text-black'
                }`}
              >
                {pending ? 'Updating...' : isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        )}

        {/* Branch Photos */}
        {branch.photos.length > 0 && (
          <section className="grid grid-cols-2 gap-2">
            {branch.photos.slice(0, 4).map((photo) => (
              <div
                key={photo.id}
                className="relative aspect-[16/9] overflow-hidden border border-white/15 bg-black/40"
              >
                <Image
                  src={photo.url}
                  alt={photo.caption ?? branch.name}
                  fill
                  unoptimized={photo.url.startsWith('data:')}
                  sizes="(max-width: 640px) 50vw, 260px"
                  className="object-cover"
                />
              </div>
            ))}
          </section>
        )}

        {/* Basic Information */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className={SECTION_HEADING}>Branch Information</h3>
            <button
              type="button"
              onClick={() => onEditFull(branch)}
              className="text-xs font-semibold text-white/75 hover:text-white"
            >
              Edit Details
            </button>
          </div>
          {branch.description && (
            <p className="text-xs leading-relaxed text-white/75">{branch.description}</p>
          )}
          <dl className="grid gap-3 border-y border-white/10 py-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-white/50">Address</dt>
              <dd className="mt-0.5 text-white">{branch.address}</dd>
            </div>
            <div>
              <dt className="text-white/50">Phone</dt>
              <dd className="mt-0.5">
                <a
                  href={toTelHref(branch.phone)}
                  className="text-brand-300 font-mono hover:underline"
                >
                  {branch.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-white/50">Email</dt>
              <dd className="mt-0.5">
                {branch.email ? (
                  <a href={`mailto:${branch.email}`} className="text-white/85 hover:underline">
                    {branch.email}
                  </a>
                ) : (
                  <span className="text-white/40">Not set</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-white/50">Branch status</dt>
              <dd className="mt-0.5 font-medium text-white">{isActive ? 'Active' : 'Inactive'}</dd>
            </div>
          </dl>
        </section>

        {/* Opening Hours */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className={SECTION_HEADING}>Opening Hours</h3>
            {editingSection === 'hours' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setHoursDraft(openingHoursToDraft(branch.openingHours));
                    setEditingSection('none');
                    setActionError(null);
                  }}
                  className="text-xs text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleSaveHours}
                  className="text-brand-300 hover:text-brand-200 text-xs font-semibold"
                >
                  {pending ? 'Saving...' : 'Save Hours'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setHoursDraft(openingHoursToDraft(branch.openingHours));
                  setEditingSection('hours');
                  setActionError(null);
                }}
                className="text-xs font-semibold text-white/75 hover:text-white"
              >
                Edit Hours
              </button>
            )}
          </div>

          {editingSection === 'hours' ? (
            <BranchHoursEditor value={hoursDraft} onChange={setHoursDraft} disabled={pending} />
          ) : (
            <ul className="divide-y divide-white/10 border border-white/15 bg-black/30 text-xs">
              {scheduleRows.map((row) => {
                const isToday = row.day === todayDay;
                return (
                  <li
                    key={row.day}
                    className={`flex items-center justify-between gap-2 px-3 py-2 ${
                      isToday ? 'border-l-brand-400 border-l-2 bg-white/[0.04]' : ''
                    }`}
                  >
                    <span className={isToday ? 'font-semibold text-white' : 'text-white/80'}>
                      {row.dayLabel}
                      {isToday && (
                        <span className="text-brand-400 ml-2 text-[10px] font-semibold uppercase">
                          Today
                        </span>
                      )}
                    </span>
                    <span
                      className={`tabular-nums ${row.isClosed ? 'text-white/40' : 'text-white/85'}`}
                    >
                      {row.hoursLabel}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Facilities & Amenities */}
        <section className="space-y-2.5 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className={SECTION_HEADING}>
              Facilities &amp; Amenities ({availableCount}/{branch.facilities.length})
            </h3>
            {editingSection === 'facilities' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setFacilitiesDraft(facilitiesToDraft(branch.facilities));
                    setEditingSection('none');
                    setActionError(null);
                  }}
                  className="text-xs text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleSaveFacilities}
                  className="text-brand-300 hover:text-brand-200 text-xs font-semibold"
                >
                  {pending ? 'Saving...' : 'Save Facilities'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFacilitiesDraft(facilitiesToDraft(branch.facilities));
                  setEditingSection('facilities');
                  setActionError(null);
                }}
                className="text-xs font-semibold text-white/75 hover:text-white"
              >
                Edit Facilities
              </button>
            )}
          </div>

          {editingSection === 'facilities' ? (
            <BranchFacilitiesEditor
              facilities={facilitiesDraft}
              presets={presets}
              onChange={setFacilitiesDraft}
              disabled={pending}
            />
          ) : branch.facilities.length === 0 ? (
            <p className="text-xs text-white/50">No facilities listed for this branch yet.</p>
          ) : (
            <ul className="divide-y divide-white/10 border border-white/15 bg-black/30">
              {branch.facilities.map((facility) => {
                const available = facility.status === 'AVAILABLE';
                return (
                  <li
                    key={facility.id}
                    className="flex items-start justify-between gap-3 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium ${
                          available ? 'text-white' : 'text-white/50 line-through'
                        }`}
                      >
                        {facility.name}
                      </p>
                      {facility.description && (
                        <p className="mt-0.5 text-[11px] text-white/50">{facility.description}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 text-[11px] whitespace-nowrap ${
                        available ? 'text-brand-300' : 'text-amber-300'
                      }`}
                    >
                      {available ? 'Available' : 'Unavailable'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5">
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirmToggle((open) => !open)}
          className="inline-flex h-9 items-center border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 disabled:opacity-40"
        >
          {isActive ? 'Deactivate Branch' : 'Reactivate Branch'}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="inline-flex h-9 items-center border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 disabled:opacity-40"
          >
            Close
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onEditFull(branch)}
            className={`${portalPrimaryButton} h-9 px-3.5 text-xs`}
          >
            <PencilIcon className="size-3.5" />
            Edit Branch
          </button>
        </div>
      </div>
    </dialog>
  );
}
