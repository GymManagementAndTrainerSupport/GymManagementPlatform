'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { matchesDeskMemberSearch } from '@/features/desk/members/lib/desk-members-query';
import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { Locale } from '@/shared/i18n/config';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import {
  portalField,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import {
  AlertCircleIcon,
  BanIcon,
  ClockIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  SearchIcon,
  UnlockIcon,
} from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import {
  DESK_LOCKER_SIZE_LABELS,
  calculateLockerChangeDifference,
  calculateLockerPeriodEndDate,
  calculateLockerRenewalDates,
  canEditLockerSetup,
  getLockerMemberEligibilityError,
  getPlanPriceForLockerSize,
  hasDuplicateLockerNumber,
  isLockerRentalExpired,
  isMemberEligibleForNewLocker,
  isReservationExpired,
  isValidLockerNumber,
} from '../lib/desk-lockers-rules';
import type {
  AssignDeskLockerInput,
  ChangeDeskLockerInput,
  CompleteReservedLockerInput,
  DeskLockerAssignmentRecord,
  DeskLockerPaymentMethod,
  DeskLockerPaymentRecord,
  DeskLockerRecord,
  DeskLockerRentalPlan,
  DeskLockerSize,
  ReleaseDeskLockerInput,
  RenewDeskLockerInput,
  UpdateDeskLockerInput,
} from '../types/desk-lockers.types';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/60 uppercase';
const SECTION_CLASS = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

type ModalView = 'details' | 'assign' | 'change' | 'renew' | 'payments' | 'edit' | 'release';

function formatDateTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function PasswordInput({
  id,
  value,
  onChange,
  label = 'Receptionist Password *',
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter password to confirm cash"
          autoComplete="current-password"
          className={`${portalField} w-full pr-10 pl-3 text-sm`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2 -translate-y-1/2 text-white/55 hover:text-white"
        >
          {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
        </button>
      </div>
    </div>
  );
}

export function LockerDetailModal({
  open,
  locale,
  todayDate,
  locker,
  allLockers,
  members,
  rentalPlans,
  assignmentHistory,
  paymentHistory,
  isBusy,
  serverError,
  onAssign,
  onCompleteReservation,
  onChangeLocker,
  onRenewLocker,
  onReleaseLocker,
  onUpdateLocker,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  todayDate: string;
  locker: DeskLockerRecord | null;
  allLockers: DeskLockerRecord[];
  members: DeskMemberRecord[];
  rentalPlans: DeskLockerRentalPlan[];
  assignmentHistory: DeskLockerAssignmentRecord[];
  paymentHistory: DeskLockerPaymentRecord[];
  isBusy: boolean;
  serverError: string | null;
  onAssign: (input: AssignDeskLockerInput) => void;
  onCompleteReservation: (input: CompleteReservedLockerInput) => void;
  onChangeLocker: (input: ChangeDeskLockerInput) => void;
  onRenewLocker: (input: RenewDeskLockerInput) => void;
  onReleaseLocker: (input: ReleaseDeskLockerInput) => void;
  onUpdateLocker: (input: UpdateDeskLockerInput) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();

  const [syncedLockerKey, setSyncedLockerKey] = useState('');
  const [view, setView] = useState<ModalView>('details');
  const [localError, setLocalError] = useState<string | null>(null);

  // Assign state
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [assignPlanId, setAssignPlanId] = useState<string>(rentalPlans[0]?.id ?? '');
  const [assignMethod, setAssignMethod] = useState<DeskLockerPaymentMethod>('CASH');
  const [assignChapaOutcome, setAssignChapaOutcome] = useState<'PAID' | 'PENDING' | 'FAILED'>(
    'PAID'
  );
  const [passwordInput, setPasswordInput] = useState('');

  // Change locker state
  const [targetLockerId, setTargetLockerId] = useState<string>('');
  const [changeMethod, setChangeMethod] = useState<DeskLockerPaymentMethod>('CASH');
  const [changeChapaOutcome, setChangeChapaOutcome] = useState<'PAID' | 'FAILED'>('PAID');

  // Renew state
  const [renewPlanId, setRenewPlanId] = useState<string>(rentalPlans[0]?.id ?? '');
  const [renewMethod, setRenewMethod] = useState<DeskLockerPaymentMethod>('CASH');
  const [renewChapaOutcome, setRenewChapaOutcome] = useState<'PAID' | 'FAILED'>('PAID');

  // Reserved completion state
  const [reserveMethod, setReserveMethod] = useState<DeskLockerPaymentMethod>('CHAPA');

  // Release state
  const [earlyReason, setEarlyReason] = useState('');

  // Edit locker setup state
  const [editNumber, setEditNumber] = useState('');
  const [editSection, setEditSection] = useState('');
  const [editSize, setEditSize] = useState<DeskLockerSize>('STANDARD');
  const [editStatus, setEditStatus] = useState<'AVAILABLE' | 'UNAVAILABLE'>('AVAILABLE');
  const [editMaintenanceNote, setEditMaintenanceNote] = useState('');

  const currentKey = locker ? `${locker.id}:${locker.updatedAt}:${locker.status}` : '';
  if (currentKey && currentKey !== syncedLockerKey) {
    setSyncedLockerKey(currentKey);
    setView('details');
    setLocalError(null);
    setMemberSearch('');
    setSelectedMemberId(null);
    setAssignPlanId(rentalPlans[0]?.id ?? '');
    setAssignMethod('CASH');
    setAssignChapaOutcome('PAID');
    setPasswordInput('');
    setTargetLockerId('');
    setRenewPlanId(locker?.currentAssignment?.planId ?? rentalPlans[0]?.id ?? '');
    setEarlyReason('');
    setEditNumber(locker?.lockerNumber ?? '');
    setEditSection(locker?.section ?? '');
    setEditSize(locker?.size ?? 'STANDARD');
    setEditStatus(locker?.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE');
    setEditMaintenanceNote(locker?.maintenanceNote ?? '');
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && locker && !dialog.open) dialog.showModal();
    if ((!open || !locker) && dialog.open) dialog.close();
  }, [open, locker]);

  const filteredMembers = useMemo(
    () => members.filter((m) => matchesDeskMemberSearch(m, memberSearch)).slice(0, 10),
    [members, memberSearch]
  );

  const selectedAssignMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) ?? null,
    [members, selectedMemberId]
  );

  const availableReplacementLockers = useMemo(() => {
    if (!locker) return [];
    return allLockers.filter((l) => l.status === 'AVAILABLE' && l.id !== locker.id);
  }, [allLockers, locker]);

  const lockerPayments = useMemo(() => {
    if (!locker) return [];
    const currentMemberId =
      locker.currentAssignment?.memberId ?? locker.currentReservation?.memberId;
    return paymentHistory.filter(
      (p) => p.lockerId === locker.id || (currentMemberId && p.memberId === currentMemberId)
    );
  }, [paymentHistory, locker]);

  const lockerAssignments = useMemo(() => {
    if (!locker) return [];
    return assignmentHistory.filter((a) => a.lockerId === locker.id);
  }, [assignmentHistory, locker]);

  if (!open || !locker) return null;

  const displayError = localError ?? serverError;
  const assignment = locker.currentAssignment;
  const reservation = locker.currentReservation;
  const rentalExpired =
    locker.status === 'OCCUPIED' && isLockerRentalExpired(assignment, todayDate);
  const reservationExpired = locker.status === 'RESERVED' && isReservationExpired(reservation);

  const assignPlan = rentalPlans.find((p) => p.id === assignPlanId) ?? rentalPlans[0];
  const assignPrice = assignPlan ? getPlanPriceForLockerSize(assignPlan, locker.size) : 0;
  const assignEndDate = assignPlan
    ? calculateLockerPeriodEndDate(todayDate, assignPlan.durationMonths)
    : todayDate;
  const assignMemberError = selectedAssignMember
    ? getLockerMemberEligibilityError(selectedAssignMember)
    : null;

  const renewPlan = rentalPlans.find((p) => p.id === renewPlanId) ?? rentalPlans[0];
  const renewPrice = renewPlan ? getPlanPriceForLockerSize(renewPlan, locker.size) : 0;
  const renewDates =
    assignment && renewPlan
      ? calculateLockerRenewalDates({
          currentExpiresAt: assignment.expiresAt,
          durationMonths: renewPlan.durationMonths,
          todayDate,
        })
      : null;

  const chosenTargetLocker =
    availableReplacementLockers.find((l) => l.id === targetLockerId) ??
    availableReplacementLockers[0] ??
    null;
  const activePlanForChange = assignment
    ? rentalPlans.find((p) => p.id === assignment.planId)
    : undefined;
  const changeDiff = chosenTargetLocker
    ? calculateLockerChangeDifference({
        fromSize: locker.size,
        toSize: chosenTargetLocker.size,
        plan: activePlanForChange,
      })
    : 0;

  const handleAssignSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedAssignMember) {
      setLocalError('Search and select a registered gym member.');
      return;
    }
    if (assignMemberError) {
      setLocalError(assignMemberError);
      return;
    }
    if (assignMethod === 'CASH' && !passwordInput.trim()) {
      setLocalError('Enter your receptionist password to record this cash payment.');
      return;
    }
    setLocalError(null);
    onAssign({
      lockerId: locker.id,
      memberId: selectedAssignMember.id,
      planId: assignPlan.id,
      paymentMethod: assignMethod,
      chapaOutcome: assignMethod === 'CHAPA' ? assignChapaOutcome : undefined,
      receptionistPassword: assignMethod === 'CASH' ? passwordInput : undefined,
      idempotencyKey: `lkr-asg-${locker.id}-${selectedAssignMember.id}-${Date.now()}`,
    });
  };

  const handleChangeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!chosenTargetLocker) {
      setLocalError('Select an available replacement locker.');
      return;
    }
    if (changeDiff > 0 && changeMethod === 'CASH' && !passwordInput.trim()) {
      setLocalError('Enter your receptionist password to confirm the upgrade cash payment.');
      return;
    }
    setLocalError(null);
    onChangeLocker({
      fromLockerId: locker.id,
      toLockerId: chosenTargetLocker.id,
      paymentMethod: changeDiff > 0 ? changeMethod : undefined,
      chapaOutcome: changeDiff > 0 && changeMethod === 'CHAPA' ? changeChapaOutcome : undefined,
      receptionistPassword: changeDiff > 0 && changeMethod === 'CASH' ? passwordInput : undefined,
    });
  };

  const handleRenewSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!renewPlan) return;
    if (renewMethod === 'CASH' && !passwordInput.trim()) {
      setLocalError('Enter your receptionist password to confirm this cash renewal.');
      return;
    }
    setLocalError(null);
    onRenewLocker({
      lockerId: locker.id,
      planId: renewPlan.id,
      paymentMethod: renewMethod,
      chapaOutcome: renewMethod === 'CHAPA' ? renewChapaOutcome : undefined,
      receptionistPassword: renewMethod === 'CASH' ? passwordInput : undefined,
    });
  };

  const handleReleaseSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!rentalExpired && earlyReason.trim().length < 3) {
      setLocalError('Provide a short early-release reason (at least 3 characters).');
      return;
    }
    setLocalError(null);
    onReleaseLocker({
      lockerId: locker.id,
      earlyReleaseReason: rentalExpired ? undefined : earlyReason.trim(),
    });
  };

  const handleEditSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidLockerNumber(editNumber)) {
      setLocalError('Enter a valid locker ID (e.g. L-101).');
      return;
    }
    if (hasDuplicateLockerNumber(allLockers, locker.branchId, editNumber, locker.id)) {
      setLocalError(`Locker ${editNumber.trim().toUpperCase()} already exists in this branch.`);
      return;
    }
    setLocalError(null);
    onUpdateLocker({
      lockerId: locker.id,
      lockerNumber: editNumber,
      section: editSection,
      size: editSize,
      status: editStatus,
      maintenanceNote: editStatus === 'UNAVAILABLE' ? editMaintenanceNote : undefined,
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isBusy) onClose();
      }}
      className="motion-safe:animate-sheet-up m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-t border-white/25 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:max-w-xl sm:animate-none sm:rounded-none sm:border sm:border-white/20"
    >
      <div className="p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden"
        />
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3.5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center border border-white/15 bg-black/50">
              {locker.status === 'AVAILABLE' && <UnlockIcon className="text-brand-400 size-5" />}
              {locker.status === 'OCCUPIED' && <LockIcon className="size-5 text-white" />}
              {locker.status === 'RESERVED' && <ClockIcon className="size-5 text-amber-300" />}
              {locker.status === 'UNAVAILABLE' && <BanIcon className="size-5 text-white/45" />}
            </span>
            <div>
              <h2 id={`${id}-title`} className="text-base font-semibold text-white">
                Locker <span className="font-mono">{locker.lockerNumber}</span>
              </h2>
              <p className="text-xs text-white/60">
                {locker.section} · {DESK_LOCKER_SIZE_LABELS[locker.size]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close modal"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* AVAILABLE / MAINTENANCE DETAILS */}
          {(locker.status === 'AVAILABLE' || locker.status === 'UNAVAILABLE') &&
            view === 'details' && (
              <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-4 border border-white/15 bg-black/40 p-4 text-sm">
                  <div>
                    <dt className={LABEL_CLASS}>Locker ID</dt>
                    <dd className="font-mono font-semibold text-white">{locker.lockerNumber}</dd>
                  </div>
                  <div>
                    <dt className={LABEL_CLASS}>Status</dt>
                    <dd className="font-medium text-white">
                      {locker.status === 'AVAILABLE' ? 'Available' : 'Unavailable (Maintenance)'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className={LABEL_CLASS}>Assignment Availability</dt>
                    <dd className="text-white/80">
                      {locker.status === 'AVAILABLE'
                        ? 'Ready for assignment to any member with an active gym membership.'
                        : locker.maintenanceNote || 'Held offline for branch maintenance.'}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  {locker.status === 'AVAILABLE' && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        setView('assign');
                      }}
                      className={`${portalPrimaryButton} flex-1 sm:flex-initial`}
                    >
                      Assign Locker
                    </button>
                  )}
                  {canEditLockerSetup(locker) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        setView('edit');
                      }}
                      className={portalQuietButton}
                    >
                      {locker.status === 'UNAVAILABLE'
                        ? 'Edit / Restore Locker'
                        : 'Edit / Maintenance'}
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* EDIT / MAINTENANCE VIEW */}
          {view === 'edit' && (
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <p className={SECTION_CLASS}>Edit Locker Setup</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-edit-num`} className={LABEL_CLASS}>
                    Locker ID *
                  </label>
                  <input
                    id={`${id}-edit-num`}
                    type="text"
                    value={editNumber}
                    onChange={(e) => setEditNumber(e.target.value)}
                    className={`${portalField} w-full px-3 font-mono text-sm uppercase`}
                  />
                </div>
                <div>
                  <label htmlFor={`${id}-edit-sec`} className={LABEL_CLASS}>
                    Section
                  </label>
                  <input
                    id={`${id}-edit-sec`}
                    type="text"
                    value={editSection}
                    onChange={(e) => setEditSection(e.target.value)}
                    className={`${portalField} w-full px-3 text-sm`}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className={LABEL_CLASS}>Size</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['STANDARD', 'LARGE'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={editSize === s}
                        onClick={() => setEditSize(s)}
                        className={`border py-2 text-xs font-medium ${
                          editSize === s
                            ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                            : 'border-white/15 bg-black/40 text-white/75'
                        }`}
                      >
                        {DESK_LOCKER_SIZE_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className={LABEL_CLASS}>Availability</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['AVAILABLE', 'UNAVAILABLE'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={editStatus === st}
                        onClick={() => setEditStatus(st)}
                        className={`border py-2 text-xs font-medium ${
                          editStatus === st
                            ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                            : 'border-white/15 bg-black/40 text-white/75'
                        }`}
                      >
                        {st === 'AVAILABLE' ? 'Available' : 'Maintenance'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {editStatus === 'UNAVAILABLE' && (
                <div>
                  <label htmlFor={`${id}-maint-note`} className={LABEL_CLASS}>
                    Maintenance Note
                  </label>
                  <input
                    id={`${id}-maint-note`}
                    type="text"
                    value={editMaintenanceNote}
                    onChange={(e) => setEditMaintenanceNote(e.target.value)}
                    placeholder="e.g. Door hinge or latch repair"
                    className={`${portalField} w-full px-3 text-sm`}
                  />
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setView('details')}
                  disabled={isBusy}
                  className={portalQuietButton}
                >
                  Back
                </button>
                <button type="submit" disabled={isBusy} className={portalPrimaryButton}>
                  {isBusy ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {/* ASSIGN LOCKER WORKFLOW */}
          {locker.status === 'AVAILABLE' && view === 'assign' && (
            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <p className={SECTION_CLASS}>Assign Locker</p>

              {/* Step 1: Member Search & Eligibility */}
              {selectedAssignMember ? (
                <div className="space-y-2">
                  <div className="border-brand-400/40 bg-brand-400/10 flex items-center justify-between gap-3 border p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PortalAvatar
                        name={selectedAssignMember.fullName}
                        avatarUrl={selectedAssignMember.avatarUrl}
                        sizeClass="size-9"
                        className="border-white/20 bg-white/10 text-white"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {selectedAssignMember.fullName}
                        </p>
                        <p className="text-brand-400 font-mono text-xs">
                          {selectedAssignMember.memberCode} · Gym expires:{' '}
                          {selectedAssignMember.membershipExpiresAt
                            ? formatShortDate(selectedAssignMember.membershipExpiresAt, locale)
                            : '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <MembershipStatusFlag status={selectedAssignMember.membershipStatus} />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMemberId(null);
                          setLocalError(null);
                        }}
                        className="text-brand-400 text-xs font-medium hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                  {assignMemberError && (
                    <p
                      role="alert"
                      className="border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
                    >
                      {assignMemberError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50" />
                    <input
                      type="search"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Search registered member by name, code, or phone"
                      className={`${portalField} w-full pr-3 pl-9`}
                    />
                  </div>
                  <ul className="max-h-44 divide-y divide-white/10 overflow-y-auto border border-white/15 bg-black/45">
                    {filteredMembers.map((m) => {
                      const eligible = isMemberEligibleForNewLocker(m);
                      return (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMemberId(m.id);
                              setLocalError(null);
                            }}
                            className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-white/5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <PortalAvatar
                                name={m.fullName}
                                avatarUrl={m.avatarUrl}
                                sizeClass="size-8"
                                className="border-white/15 bg-white/10 text-white"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-white">
                                  {m.fullName}
                                </p>
                                <p className="text-brand-400 font-mono text-[11px]">
                                  {m.memberCode}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <MembershipStatusFlag status={m.membershipStatus} />
                              {!eligible && (
                                <span className="block text-[10px] text-rose-300">Ineligible</span>
                              )}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Step 4 & 5: Locker Rental Duration & Price */}
              <div>
                <span className={LABEL_CLASS}>Locker Rental Duration</span>
                <div className="grid gap-2 sm:grid-cols-3">
                  {rentalPlans.map((plan) => {
                    const price = getPlanPriceForLockerSize(plan, locker.size);
                    const active = assignPlan?.id === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAssignPlanId(plan.id)}
                        className={`border p-2.5 text-left transition-colors ${
                          active
                            ? 'border-brand-400 bg-brand-400/15 text-white'
                            : 'border-white/15 bg-black/40 text-white/80 hover:border-white/30'
                        }`}
                      >
                        <p className="text-xs font-semibold">{plan.name}</p>
                        <p className="text-brand-300 mt-1 font-mono text-sm font-bold">
                          {formatPrice(price, plan.currency, locale)}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs text-white/65 tabular-nums">
                  Locker rental coverage: {formatShortDate(todayDate, locale)} –{' '}
                  {formatShortDate(assignEndDate, locale)} (independent of gym membership)
                </p>
              </div>

              {/* Step 6: Payment Method */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between">
                  <span className={LABEL_CLASS}>Payment Method</span>
                  <span className="text-brand-300 font-mono text-sm font-bold">
                    {formatPrice(assignPrice, 'ETB', locale)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['CASH', 'CHAPA'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={assignMethod === m}
                      onClick={() => setAssignMethod(m)}
                      className={`border py-2 text-xs font-semibold ${
                        assignMethod === m
                          ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                          : 'border-white/15 bg-black/40 text-white/75'
                      }`}
                    >
                      {m === 'CASH' ? 'Cash (Receptionist)' : 'Chapa Checkout'}
                    </button>
                  ))}
                </div>

                {assignMethod === 'CASH' ? (
                  <PasswordInput
                    id={`${id}-assign-pwd`}
                    value={passwordInput}
                    onChange={setPasswordInput}
                  />
                ) : (
                  <div className="space-y-1.5 border border-white/15 bg-black/40 p-3">
                    <span className={LABEL_CLASS}>Chapa Payment Status (Demo)</span>
                    <div className="grid gap-1.5 sm:grid-cols-3">
                      {(
                        [
                          { value: 'PAID', label: 'Paid (Occupy)' },
                          { value: 'PENDING', label: 'Pending (Reserve)' },
                          { value: 'FAILED', label: 'Failed (Cancel)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={assignChapaOutcome === opt.value}
                          onClick={() => setAssignChapaOutcome(opt.value)}
                          className={`border px-2 py-1.5 text-xs font-medium ${
                            assignChapaOutcome === opt.value
                              ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                              : 'border-white/15 text-white/75'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('details');
                  }}
                  disabled={isBusy}
                  className={portalQuietButton}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isBusy || !selectedAssignMember || assignMemberError !== null}
                  className={portalPrimaryButton}
                >
                  {isBusy ? 'Processing…' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          )}

          {/* RESERVED LOCKER DETAILS */}
          {locker.status === 'RESERVED' && reservation && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border border-amber-300/35 bg-amber-400/10 p-3.5">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-amber-200 uppercase">
                    {reservationExpired ? 'Reservation Expired' : 'Pending Chapa Reservation'}
                  </p>
                  <p className="mt-0.5 text-xs text-white/80 tabular-nums">
                    Hold window until {formatDateTime(reservation.reservedUntil, locale)}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-amber-200">
                  {formatPrice(reservation.amount, reservation.currency, locale)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border border-white/15 bg-black/40 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <PortalAvatar
                    name={reservation.memberName}
                    avatarUrl={reservation.memberAvatarUrl}
                    sizeClass="size-10"
                    className="border-white/20 bg-white/10 text-white"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {reservation.memberName}
                    </p>
                    <p className="text-brand-400 font-mono text-xs">{reservation.memberCode}</p>
                  </div>
                </div>
                <MembershipStatusFlag status={reservation.memberGymMembershipStatus} />
              </div>

              <dl className="grid grid-cols-2 gap-3 border border-white/15 bg-black/40 p-3.5 text-xs">
                <div>
                  <dt className={LABEL_CLASS}>Rental Plan</dt>
                  <dd className="text-sm text-white">{reservation.planName}</dd>
                </div>
                <div>
                  <dt className={LABEL_CLASS}>Reference</dt>
                  <dd className="font-mono text-white/80">{reservation.reference}</dd>
                </div>
              </dl>

              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  {(['CHAPA', 'CASH'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={reserveMethod === m}
                      onClick={() => setReserveMethod(m)}
                      className={`border py-2 text-xs font-semibold ${
                        reserveMethod === m
                          ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                          : 'border-white/15 bg-black/40 text-white/75'
                      }`}
                    >
                      {m === 'CHAPA' ? 'Confirm Chapa Paid' : 'Pay Cash Instead'}
                    </button>
                  ))}
                </div>

                {reserveMethod === 'CASH' && (
                  <PasswordInput
                    id={`${id}-res-pwd`}
                    value={passwordInput}
                    onChange={setPasswordInput}
                  />
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      if (reserveMethod === 'CASH' && !passwordInput.trim()) {
                        setLocalError('Enter your receptionist password to record cash.');
                        return;
                      }
                      setLocalError(null);
                      onCompleteReservation({
                        lockerId: locker.id,
                        action: 'CONFIRM_PAID',
                        paymentMethod: reserveMethod,
                        receptionistPassword: reserveMethod === 'CASH' ? passwordInput : undefined,
                      });
                    }}
                    className={`${portalPrimaryButton} flex-1 sm:flex-initial`}
                  >
                    Complete &amp; Occupy
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      onCompleteReservation({
                        lockerId: locker.id,
                        action: reservationExpired ? 'RELEASE_EXPIRED' : 'FAIL_OR_CANCEL',
                      })
                    }
                    className={portalQuietButton}
                  >
                    {reservationExpired ? 'Release Expired Hold' : 'Cancel Reservation'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* OCCUPIED LOCKER DETAILS */}
          {locker.status === 'OCCUPIED' && assignment && view === 'details' && (
            <div className="space-y-4">
              {/* Assigned Member */}
              <div className="flex items-center justify-between gap-3 border border-white/15 bg-black/40 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <PortalAvatar
                    name={assignment.memberName}
                    avatarUrl={assignment.memberAvatarUrl}
                    sizeClass="size-10"
                    className="border-white/20 bg-white/10 text-white"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {assignment.memberName}
                    </p>
                    <p className="text-brand-400 font-mono text-xs">{assignment.memberCode}</p>
                  </div>
                </div>
                <MembershipStatusFlag status={assignment.memberGymMembershipStatus} />
              </div>

              {/* Independent Membership vs Locker Rental Dates */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border border-white/15 bg-black/40 p-3.5">
                  <p className={LABEL_CLASS}>Gym Membership (Separate)</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {assignment.memberGymMembershipStatus.replace('_', ' ')}
                  </p>
                  <p className="mt-1 text-xs text-white/65 tabular-nums">
                    Gym expiry:{' '}
                    {assignment.memberGymMembershipExpiresAt
                      ? formatShortDate(assignment.memberGymMembershipExpiresAt, locale)
                      : '—'}
                  </p>
                  {assignment.memberGymMembershipStatus !== 'ACTIVE' &&
                    assignment.memberGymMembershipStatus !== 'EXPIRING_SOON' &&
                    !rentalExpired && (
                      <p className="mt-1.5 text-[11px] text-amber-200">
                        Gym membership expired — locker remains held until locker rental ends.
                      </p>
                    )}
                </div>

                <div
                  className={`border p-3.5 ${
                    rentalExpired
                      ? 'border-red-500/45 bg-red-500/10'
                      : 'border-brand-400/35 bg-brand-400/5'
                  }`}
                >
                  <p className={LABEL_CLASS}>Locker Rental Subscription</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {assignment.planName} ·{' '}
                    {formatPrice(assignment.rentalPrice, assignment.currency, locale)}
                  </p>
                  <p className="mt-1 text-xs text-white/75 tabular-nums">
                    Start: {formatShortDate(assignment.startDate, locale)}
                  </p>
                  <p
                    className={`mt-0.5 text-xs font-semibold tabular-nums ${
                      rentalExpired ? 'text-red-300' : 'text-brand-300'
                    }`}
                  >
                    Locker expiry: {formatShortDate(assignment.expiresAt, locale)}
                    {rentalExpired ? ' (Expired)' : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('renew');
                  }}
                  className={portalPrimaryButton}
                >
                  Renew Locker Rental
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('change');
                  }}
                  className={portalQuietButton}
                >
                  Change Locker
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('payments');
                  }}
                  className={portalQuietButton}
                >
                  Payment Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('release');
                  }}
                  className="focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center border border-rose-400/35 bg-rose-500/10 px-3.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20 focus-visible:outline-2"
                >
                  Release Locker
                </button>
              </div>
            </div>
          )}

          {/* CHANGE LOCKER VIEW */}
          {locker.status === 'OCCUPIED' && assignment && view === 'change' && (
            <form onSubmit={handleChangeSubmit} className="space-y-4">
              <p className={SECTION_CLASS}>Change Locker Assignment</p>
              <p className="text-xs text-white/75">
                Move <span className="font-semibold text-white">{assignment.memberName}</span> from{' '}
                <span className="font-mono text-white">{locker.lockerNumber}</span> (keeps rental
                expiry {formatShortDate(assignment.expiresAt, locale)}).
              </p>

              {availableReplacementLockers.length === 0 ? (
                <p className="border border-white/15 bg-black/40 p-3 text-xs text-white/65">
                  No other lockers are currently Available in this branch.
                </p>
              ) : (
                <>
                  <div>
                    <span className={LABEL_CLASS}>Select Available Replacement Locker</span>
                    <div className="grid max-h-44 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                      {availableReplacementLockers.map((candidate) => {
                        const active = chosenTargetLocker?.id === candidate.id;
                        return (
                          <button
                            key={candidate.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setTargetLockerId(candidate.id)}
                            className={`border px-2.5 py-2 text-left text-xs ${
                              active
                                ? 'border-brand-400 bg-brand-400/15 text-white'
                                : 'border-white/15 bg-black/40 text-white/75 hover:border-white/30'
                            }`}
                          >
                            <span className="block font-mono font-bold">
                              {candidate.lockerNumber}
                            </span>
                            <span className="text-[10px] text-white/55">
                              {DESK_LOCKER_SIZE_LABELS[candidate.size]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border border-white/15 bg-black/40 p-3 text-xs">
                    {changeDiff > 0 ? (
                      <p className="font-medium text-amber-200">
                        Size upgrade difference ({DESK_LOCKER_SIZE_LABELS[locker.size]} → Large):{' '}
                        <span className="font-mono font-bold">
                          +{formatPrice(changeDiff, 'ETB', locale)}
                        </span>
                      </p>
                    ) : (
                      <p className="text-white/75">
                        Additional charge: <span className="font-mono font-semibold">0 ETB</span>
                      </p>
                    )}
                  </div>

                  {changeDiff > 0 && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        {(['CASH', 'CHAPA'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            aria-pressed={changeMethod === m}
                            onClick={() => setChangeMethod(m)}
                            className={`border py-2 text-xs font-semibold ${
                              changeMethod === m
                                ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                                : 'border-white/15 bg-black/40 text-white/75'
                            }`}
                          >
                            {m === 'CASH' ? 'Cash Upgrade' : 'Chapa Upgrade'}
                          </button>
                        ))}
                      </div>
                      {changeMethod === 'CASH' ? (
                        <PasswordInput
                          id={`${id}-chg-pwd`}
                          value={passwordInput}
                          onChange={setPasswordInput}
                        />
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {(['PAID', 'FAILED'] as const).map((o) => (
                            <button
                              key={o}
                              type="button"
                              aria-pressed={changeChapaOutcome === o}
                              onClick={() => setChangeChapaOutcome(o)}
                              className={`border py-1.5 text-xs ${
                                changeChapaOutcome === o
                                  ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                                  : 'border-white/15 text-white/75'
                              }`}
                            >
                              {o === 'PAID' ? 'Chapa Paid' : 'Chapa Failed'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setView('details')}
                  disabled={isBusy}
                  className={portalQuietButton}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isBusy || !chosenTargetLocker}
                  className={portalPrimaryButton}
                >
                  {isBusy ? 'Transferring…' : 'Confirm Locker Change'}
                </button>
              </div>
            </form>
          )}

          {/* RENEW LOCKER VIEW */}
          {locker.status === 'OCCUPIED' && assignment && view === 'renew' && (
            <form onSubmit={handleRenewSubmit} className="space-y-4">
              <p className={SECTION_CLASS}>Renew Locker Rental</p>
              <p className="text-xs text-white/70">
                Extends locker rental independently without modifying gym membership dates.
              </p>

              <div className="grid gap-2 sm:grid-cols-3">
                {rentalPlans.map((plan) => {
                  const price = getPlanPriceForLockerSize(plan, locker.size);
                  const active = renewPlan?.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRenewPlanId(plan.id)}
                      className={`border p-2.5 text-left ${
                        active
                          ? 'border-brand-400 bg-brand-400/15 text-white'
                          : 'border-white/15 bg-black/40 text-white/80'
                      }`}
                    >
                      <p className="text-xs font-semibold">{plan.name}</p>
                      <p className="text-brand-300 mt-1 font-mono text-sm font-bold">
                        {formatPrice(price, plan.currency, locale)}
                      </p>
                    </button>
                  );
                })}
              </div>

              {renewDates && (
                <div className="border border-white/15 bg-black/40 p-3 text-xs tabular-nums">
                  <p className="text-white/70">
                    Current expiry: {formatShortDate(assignment.expiresAt, locale)}
                  </p>
                  <p className="text-brand-300 mt-0.5 font-semibold">
                    New locker expiry: {formatShortDate(renewDates.newExpiresAt, locale)}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {(['CASH', 'CHAPA'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={renewMethod === m}
                    onClick={() => setRenewMethod(m)}
                    className={`border py-2 text-xs font-semibold ${
                      renewMethod === m
                        ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                        : 'border-white/15 bg-black/40 text-white/75'
                    }`}
                  >
                    {m === 'CASH'
                      ? `Cash (${formatPrice(renewPrice, 'ETB', locale)})`
                      : `Chapa (${formatPrice(renewPrice, 'ETB', locale)})`}
                  </button>
                ))}
              </div>

              {renewMethod === 'CASH' ? (
                <PasswordInput
                  id={`${id}-rnw-pwd`}
                  value={passwordInput}
                  onChange={setPasswordInput}
                />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {(['PAID', 'FAILED'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      aria-pressed={renewChapaOutcome === o}
                      onClick={() => setRenewChapaOutcome(o)}
                      className={`border py-1.5 text-xs ${
                        renewChapaOutcome === o
                          ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                          : 'border-white/15 text-white/75'
                      }`}
                    >
                      {o === 'PAID' ? 'Chapa Paid' : 'Chapa Failed'}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setView('details')}
                  disabled={isBusy}
                  className={portalQuietButton}
                >
                  Back
                </button>
                <button type="submit" disabled={isBusy} className={portalPrimaryButton}>
                  {isBusy ? 'Renewing…' : 'Confirm Renewal'}
                </button>
              </div>
            </form>
          )}

          {/* RELEASE LOCKER VIEW */}
          {locker.status === 'OCCUPIED' && assignment && view === 'release' && (
            <form onSubmit={handleReleaseSubmit} className="space-y-4">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-rose-300 uppercase">
                Release Locker
              </p>
              <p className="text-xs text-white/75">
                {rentalExpired
                  ? `Locker rental expired on ${formatShortDate(assignment.expiresAt, locale)}. Releasing returns ${locker.lockerNumber} to Available while keeping assignment and payment history.`
                  : `Rental is active until ${formatShortDate(assignment.expiresAt, locale)}. Early release requires an authorized front-desk reason.`}
              </p>

              {!rentalExpired && (
                <div>
                  <label htmlFor={`${id}-early-reason`} className={LABEL_CLASS}>
                    Authorized Early-Release Reason *
                  </label>
                  <input
                    id={`${id}-early-reason`}
                    type="text"
                    value={earlyReason}
                    onChange={(e) => setEarlyReason(e.target.value)}
                    placeholder="e.g. Member returned key early and requested checkout"
                    className={`${portalField} w-full px-3 text-sm`}
                  />
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setView('details')}
                  disabled={isBusy}
                  className={portalQuietButton}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex h-10 items-center justify-center bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                >
                  {isBusy ? 'Releasing…' : 'Confirm Release'}
                </button>
              </div>
            </form>
          )}

          {/* PAYMENT & ASSIGNMENT HISTORY VIEW */}
          {view === 'payments' && (
            <div className="space-y-4">
              <p className={SECTION_CLASS}>Locker Payments &amp; History</p>
              <ul className="max-h-60 divide-y divide-white/10 overflow-y-auto border border-white/15 bg-black/40">
                {lockerPayments.length === 0 ? (
                  <li className="px-3 py-4 text-xs text-white/55">No payment records found.</li>
                ) : (
                  lockerPayments.map((pay) => (
                    <li key={pay.id} className="px-3.5 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">
                          {pay.planName} · {pay.paymentMethod}
                        </span>
                        <span className="text-brand-300 font-mono font-bold">
                          {formatPrice(pay.amount, pay.currency, locale)} ({pay.paymentStatus})
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-white/55">
                        {pay.receiptNumber ? `#${pay.receiptNumber} · ` : ''}
                        {pay.reference} · {formatDateTime(pay.createdAt, locale)}
                      </p>
                    </li>
                  ))
                )}
              </ul>

              {lockerAssignments.length > 0 && (
                <div className="space-y-1.5">
                  <p className={LABEL_CLASS}>Locker Assignment Log</p>
                  <ul className="max-h-36 divide-y divide-white/10 overflow-y-auto border border-white/10 bg-black/30 text-xs">
                    {lockerAssignments.map((item) => (
                      <li key={item.id} className="px-3 py-2 text-white/75">
                        <span className="font-medium text-white">{item.memberName}</span> (
                        {item.memberCode}) · {item.status} · {item.startDate} → {item.expiresAt}
                        {item.movedToLockerNumber ? ` → Moved to ${item.movedToLockerNumber}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex justify-end border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setView('details')}
                  className={portalQuietButton}
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {displayError && (
            <p
              role="alert"
              className="flex items-start gap-2 border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
              <span>{displayError}</span>
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
