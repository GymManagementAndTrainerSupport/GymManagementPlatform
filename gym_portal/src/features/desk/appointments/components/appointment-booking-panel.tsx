'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { matchesDeskMemberSearch } from '@/features/desk/members/lib/desk-members-query';
import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { Locale } from '@/shared/i18n/config';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import {
  portalField,
  portalGlassPanel,
  portalPageTitle,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  CloseIcon,
  SearchIcon,
} from '@/shared/ui/icons';
import {
  APPOINTMENT_DURATION_OPTIONS,
  APPOINTMENT_TYPE_LABELS,
  type AppointmentInterval,
  type AppointmentType,
  DEFAULT_DURATION_BY_TYPE,
} from '@/shared/utils/appointment-meta';
import { addDaysIso } from '@/shared/utils/calendar-week';
import { formatLongDate } from '@/shared/utils/format-date';
import {
  getAvailableDeskTrainersForDate,
  getMemberAppointmentEligibilityMessage,
  isMemberMembershipEligibleForAppointment,
} from '../lib/desk-appointment-rules';
import type {
  BookDeskAppointmentInput,
  DeskAppointmentRecord,
  DeskAppointmentTrainer,
  DeskBranchScheduleHours,
} from '../types/desk-appointments.types';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/65 uppercase';
const SECTION_CLASS = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

const APPOINTMENT_TYPES: AppointmentType[] = ['TRAINING_SESSION', 'ASSESSMENT', 'CONSULTATION'];

function BookingFormBody({
  locale,
  todayDate,
  branches,
  members,
  trainers,
  appointments,
  baselineBusySlots,
  isBusy,
  errorMessage,
  onSubmit,
  onClose,
}: {
  locale: Locale;
  todayDate: string;
  branches: DeskBranchScheduleHours[];
  members: DeskMemberRecord[];
  trainers: DeskAppointmentTrainer[];
  appointments: DeskAppointmentRecord[];
  baselineBusySlots: Record<string, AppointmentInterval[]>;
  isBusy: boolean;
  errorMessage: string | null;
  onSubmit: (input: BookDeskAppointmentInput) => void;
  onClose: () => void;
}) {
  const id = useId();
  const activeBranches = useMemo(() => branches.filter((b) => b.isActive), [branches]);
  const tomorrowIso = useMemo(() => addDaysIso(todayDate, 1), [todayDate]);

  const [step, setStep] = useState<'form' | 'review'>('form');
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [branchName, setBranchName] = useState<string>(activeBranches[0]?.branchName ?? '');
  const [date, setDate] = useState<string>(tomorrowIso);
  const [type, setType] = useState<AppointmentType>('TRAINING_SESSION');
  const [durationMinutes, setDurationMinutes] = useState<number>(
    DEFAULT_DURATION_BY_TYPE.TRAINING_SESSION
  );
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [selectedSlotStart, setSelectedSlotStart] = useState<string>('');
  const [purpose, setPurpose] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) ?? null,
    [members, selectedMemberId]
  );

  const filteredMembers = useMemo(() => {
    const matched = members.filter((m) => matchesDeskMemberSearch(m, memberSearch));
    return matched.slice(0, 12);
  }, [members, memberSearch]);

  const memberIssue = selectedMember
    ? getMemberAppointmentEligibilityMessage(selectedMember)
    : null;
  const isMemberEligible = isMemberMembershipEligibleForAppointment(selectedMember);

  const activeBranch = useMemo(
    () => activeBranches.find((b) => b.branchName === branchName) ?? activeBranches[0],
    [activeBranches, branchName]
  );

  const availableTrainers = useMemo(() => {
    return getAvailableDeskTrainersForDate({
      trainers,
      branch: activeBranch,
      dateIso: date,
      appointments,
      memberId: selectedMember?.id ?? null,
      baselineBusySlots,
      durationMinutes,
    });
  }, [
    trainers,
    activeBranch,
    date,
    appointments,
    selectedMember?.id,
    baselineBusySlots,
    durationMinutes,
  ]);

  const activeTrainerEntry = useMemo(
    () =>
      availableTrainers.find((entry) => entry.trainer.id === selectedTrainerId) ??
      availableTrainers[0] ??
      null,
    [availableTrainers, selectedTrainerId]
  );

  const availableSlots = useMemo(() => activeTrainerEntry?.slots ?? [], [activeTrainerEntry]);
  const chosenSlot =
    availableSlots.find((slot) => slot.startTime === selectedSlotStart) ??
    availableSlots[0] ??
    null;

  const handleSelectMember = (member: DeskMemberRecord) => {
    setSelectedMemberId(member.id);
    setLocalError(null);
    if (activeBranches.some((b) => b.branchName === member.branchName)) {
      setBranchName(member.branchName);
    }
    setSelectedSlotStart('');
  };

  const handleTypeChange = (nextType: AppointmentType) => {
    setType(nextType);
    setDurationMinutes(DEFAULT_DURATION_BY_TYPE[nextType]);
    setSelectedSlotStart('');
    setLocalError(null);
  };

  const handleProceedToReview = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedMember) {
      setLocalError('Search for and select a gym member.');
      return;
    }
    if (memberIssue) {
      setLocalError(memberIssue);
      return;
    }
    if (!activeBranch) {
      setLocalError('Choose a gym branch.');
      return;
    }
    if (!activeTrainerEntry) {
      setLocalError('No available trainer has open slots on this date and branch.');
      return;
    }
    if (!chosenSlot) {
      setLocalError('Select an available time slot.');
      return;
    }
    const trimmedPurpose = purpose.trim();
    if (trimmedPurpose.length < 2 || trimmedPurpose.length > 140) {
      setLocalError('Specify an appointment purpose (2–140 characters).');
      return;
    }
    setLocalError(null);
    setStep('review');
  };

  const handleConfirm = () => {
    if (!selectedMember || !activeBranch || !activeTrainerEntry || !chosenSlot) return;
    setLocalError(null);
    onSubmit({
      memberId: selectedMember.id,
      trainerId: activeTrainerEntry.trainer.id,
      branchName: activeBranch.branchName,
      date,
      startTime: chosenSlot.startTime,
      endTime: chosenSlot.endTime,
      type,
      purpose: purpose.trim(),
    });
  };

  const displayError = localError ?? errorMessage;

  if (step === 'review' && selectedMember && activeBranch && activeTrainerEntry && chosenSlot) {
    return (
      <div className="space-y-5">
        <div>
          <p className={SECTION_CLASS}>Step 2 of 2 · Review Booking</p>
          <h3 className="mt-1 text-base font-semibold text-white">Confirm appointment details</h3>
          <p className="mt-0.5 text-xs text-white/65">
            Verify participant, trainer, branch, time slot, and purpose before booking.
          </p>
        </div>

        <dl className="divide-y divide-white/10 border border-white/15 bg-black/45">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-white/55">Member</dt>
            <dd className="text-right font-semibold text-white">
              {selectedMember.fullName}{' '}
              <span className="text-brand-400 font-mono text-xs">{selectedMember.memberCode}</span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-white/55">Trainer</dt>
            <dd className="text-right font-medium text-white">
              {activeTrainerEntry.trainer.fullName}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-white/55">Branch</dt>
            <dd className="text-right text-white/90">{activeBranch.branchName}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-white/55">Date &amp; time</dt>
            <dd className="text-right font-medium text-white tabular-nums">
              {formatLongDate(date, locale)} · {chosenSlot.startTime}–{chosenSlot.endTime}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-white/55">Purpose</dt>
            <dd className="text-right text-white">
              <span className="block text-[11px] font-semibold text-white/60 uppercase">
                {APPOINTMENT_TYPE_LABELS[type]}
              </span>
              <span>{purpose.trim()}</span>
            </dd>
          </div>
        </dl>

        {displayError && (
          <p
            role="alert"
            className="flex items-start gap-2 border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
            <span>{displayError}</span>
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setStep('form')}
            disabled={isBusy}
            className={portalQuietButton}
          >
            Back to Edit
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isBusy}
            className={portalPrimaryButton}
          >
            <CheckIcon className="size-4" />
            {isBusy ? 'Booking…' : 'Confirm Booking'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleProceedToReview} noValidate className="space-y-5">
      {/* 1. Member Picker */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className={SECTION_CLASS}>1. Member</p>
          {selectedMember && (
            <button
              type="button"
              onClick={() => {
                setSelectedMemberId(null);
                setSelectedSlotStart('');
                setLocalError(null);
              }}
              className="text-brand-400 hover:text-brand-300 text-xs font-medium"
            >
              Change member
            </button>
          )}
        </div>

        {selectedMember ? (
          <div className="space-y-2">
            <div className="border-brand-400/40 bg-brand-400/10 flex items-center justify-between gap-3 border px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <PortalAvatar
                  name={selectedMember.fullName}
                  avatarUrl={selectedMember.avatarUrl}
                  sizeClass="size-9"
                  className="border-white/20 bg-white/10 text-white"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {selectedMember.fullName}
                  </p>
                  <p className="text-brand-400 font-mono text-xs">
                    {selectedMember.memberCode} ·{' '}
                    <span className="font-sans text-white/65">{selectedMember.branchName}</span>
                  </p>
                </div>
              </div>
              <MembershipStatusFlag status={selectedMember.membershipStatus} />
            </div>

            {memberIssue && (
              <p
                role="alert"
                className="flex items-start gap-2 border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
                <span>{memberIssue}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <label htmlFor={`${id}-member-search`} className="sr-only">
                Search members by name, code, or phone
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
              />
              <input
                id={`${id}-member-search`}
                type="search"
                value={memberSearch}
                onChange={(event) => setMemberSearch(event.target.value)}
                placeholder="Search member by name, code (SGA-1937), or phone"
                autoComplete="off"
                className={`${portalField} w-full pr-3 pl-9`}
              />
            </div>

            <ul className="max-h-48 divide-y divide-white/10 overflow-y-auto border border-white/15 bg-black/45">
              {filteredMembers.length === 0 ? (
                <li className="px-3 py-4 text-center text-xs text-white/60">
                  No members match &ldquo;{memberSearch}&rdquo;.
                </li>
              ) : (
                filteredMembers.map((member) => {
                  const eligible = isMemberMembershipEligibleForAppointment(member);
                  return (
                    <li key={member.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectMember(member)}
                        className="focus-visible:outline-brand-400 flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <PortalAvatar
                            name={member.fullName}
                            avatarUrl={member.avatarUrl}
                            sizeClass="size-8"
                            className="border-white/15 bg-white/10 text-white"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">
                              {member.fullName}
                            </p>
                            <p className="text-brand-400 font-mono text-[11px]">
                              {member.memberCode} ·{' '}
                              <span className="font-sans text-white/55">{member.branchName}</span>
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <MembershipStatusFlag status={member.membershipStatus} />
                          {!eligible && (
                            <span className="block text-[10px] text-rose-300">Ineligible</span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </section>

      {/* 2. Branch, Date & Purpose Type */}
      <section className="space-y-3 border-t border-white/10 pt-4">
        <p className={SECTION_CLASS}>2. Branch &amp; Date</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-branch`} className={LABEL_CLASS}>
              Branch
            </label>
            <select
              id={`${id}-branch`}
              value={activeBranch?.branchName ?? ''}
              onChange={(event) => {
                setBranchName(event.target.value);
                setSelectedTrainerId('');
                setSelectedSlotStart('');
              }}
              className={`${portalField} w-full px-3 text-sm`}
            >
              {activeBranches.map((b) => (
                <option key={b.branchId} value={b.branchName} className="bg-zinc-900">
                  {b.branchName} ({b.openTime}–{b.closeTime})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor={`${id}-date`}
                className="text-[10px] font-semibold tracking-[0.08em] text-white/65 uppercase"
              >
                Date
              </label>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setDate(todayDate);
                    setSelectedSlotStart('');
                  }}
                  className={
                    date === todayDate
                      ? 'text-brand-400 font-semibold'
                      : 'text-white/55 hover:text-white'
                  }
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDate(tomorrowIso);
                    setSelectedSlotStart('');
                  }}
                  className={
                    date === tomorrowIso
                      ? 'text-brand-400 font-semibold'
                      : 'text-white/55 hover:text-white'
                  }
                >
                  Tomorrow
                </button>
              </div>
            </div>
            <input
              id={`${id}-date`}
              type="date"
              min={todayDate}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setSelectedSlotStart('');
              }}
              className={`${portalField} w-full px-3 text-sm`}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_7.5rem]">
          <div>
            <span className={LABEL_CLASS}>Appointment Type</span>
            <div className="grid grid-cols-3 gap-1.5">
              {APPOINTMENT_TYPES.map((item) => {
                const active = type === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleTypeChange(item)}
                    className={`focus-visible:outline-brand-400 border px-2 py-2 text-center text-xs font-medium transition-colors focus-visible:outline-2 ${
                      active
                        ? 'border-brand-400 bg-brand-400/20 text-brand-300'
                        : 'border-white/15 bg-black/40 text-white/75 hover:border-white/30'
                    }`}
                  >
                    {APPOINTMENT_TYPE_LABELS[item].replace(' Session', '')}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-duration`} className={LABEL_CLASS}>
              Duration
            </label>
            <select
              id={`${id}-duration`}
              value={durationMinutes}
              onChange={(event) => {
                setDurationMinutes(Number(event.target.value));
                setSelectedSlotStart('');
              }}
              className={`${portalField} w-full px-2.5 text-sm`}
            >
              {APPOINTMENT_DURATION_OPTIONS.map((opt) => (
                <option key={opt.minutes} value={opt.minutes} className="bg-zinc-900">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 3. Available Trainer */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <p className={SECTION_CLASS}>3. Available Trainer</p>
        {availableTrainers.length === 0 ? (
          <p className="border border-white/15 bg-black/40 p-3 text-xs text-white/65">
            No trainers have conflict-free {durationMinutes}-minute slots at{' '}
            {activeBranch?.branchName ?? 'this branch'} on {formatLongDate(date, locale)}. Try
            selecting another date or branch.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {availableTrainers.map(({ trainer, slots }) => {
              const active = activeTrainerEntry?.trainer.id === trainer.id;
              return (
                <button
                  key={trainer.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedTrainerId(trainer.id);
                    setSelectedSlotStart('');
                  }}
                  className={`focus-visible:outline-brand-400 flex items-center gap-2.5 border p-2.5 text-left transition-colors focus-visible:outline-2 ${
                    active
                      ? 'border-brand-400 bg-brand-400/15 text-white'
                      : 'border-white/15 bg-black/40 text-white/75 hover:border-white/30'
                  }`}
                >
                  <PortalAvatar
                    name={trainer.fullName}
                    avatarUrl={trainer.avatarUrl}
                    sizeClass="size-8"
                    className="border-white/20 bg-zinc-900 text-white"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{trainer.fullName}</p>
                    <p className="truncate text-[11px] text-white/60">
                      {slots.length} open {slots.length === 1 ? 'slot' : 'slots'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Available Time Slots */}
      {activeTrainerEntry && availableSlots.length > 0 && (
        <section className="space-y-2.5 border-t border-white/10 pt-4">
          <p className={SECTION_CLASS}>4. Available Time Slot</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {availableSlots.map((slot) => {
              const selected = chosenSlot?.startTime === slot.startTime;
              return (
                <button
                  key={slot.startTime}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedSlotStart(slot.startTime)}
                  className={`focus-visible:outline-brand-400 border px-2.5 py-2 font-mono text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 ${
                    selected
                      ? 'border-brand-400 bg-brand-400/20 text-brand-300'
                      : 'border-white/15 bg-black/40 text-white/80 hover:border-white/30'
                  }`}
                >
                  {slot.startTime}–{slot.endTime}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Purpose */}
      <section className="space-y-2 border-t border-white/10 pt-4">
        <p className={SECTION_CLASS}>5. Appointment Purpose</p>
        <div>
          <label htmlFor={`${id}-purpose`} className="sr-only">
            Appointment purpose
          </label>
          <input
            id={`${id}-purpose`}
            type="text"
            maxLength={140}
            value={purpose}
            onChange={(event) => setPurpose(event.target.value)}
            placeholder="e.g. Monthly strength check-in & technique review"
            className={`${portalField} w-full px-3 text-sm`}
          />
        </div>
      </section>

      {displayError && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
          <span>{displayError}</span>
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={isBusy} className={portalQuietButton}>
          Cancel
        </button>
        <button
          type="submit"
          disabled={isBusy || (selectedMember !== null && !isMemberEligible)}
          className={portalPrimaryButton}
        >
          Review Booking
        </button>
      </div>
    </form>
  );
}

/**
 * Large screen (`md+`): right-anchored side panel for Book Appointment.
 */
export function AppointmentBookingSidePanel({
  open,
  locale,
  todayDate,
  branches,
  members,
  trainers,
  appointments,
  baselineBusySlots,
  isBusy,
  errorMessage,
  onSubmit,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  todayDate: string;
  branches: DeskBranchScheduleHours[];
  members: DeskMemberRecord[];
  trainers: DeskAppointmentTrainer[];
  appointments: DeskAppointmentRecord[];
  baselineBusySlots: Record<string, AppointmentInterval[]>;
  isBusy: boolean;
  errorMessage: string | null;
  onSubmit: (input: BookDeskAppointmentInput) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isBusy) onClose();
      }}
      className="font-display border-t-brand-400 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[33rem] overflow-hidden border-t-2 border-l border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
        <h2 id={titleId} className="font-heading text-xl font-semibold tracking-[0.02em] uppercase">
          Book Appointment
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close booking panel"
          className="focus-visible:outline-brand-400 grid size-9 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <BookingFormBody
          locale={locale}
          todayDate={todayDate}
          branches={branches}
          members={members}
          trainers={trainers}
          appointments={appointments}
          baselineBusySlots={baselineBusySlots}
          isBusy={isBusy}
          errorMessage={errorMessage}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      </div>
    </dialog>
  );
}

/**
 * Small screen (`< md`): full-page view for Book Appointment without a modal wrapper.
 */
export function AppointmentBookingFullPage(props: React.ComponentProps<typeof BookingFormBody>) {
  return (
    <div className="space-y-4 py-1">
      <div>
        <button
          type="button"
          onClick={props.onClose}
          disabled={props.isBusy}
          className="focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white focus-visible:outline-2"
        >
          <ChevronLeftIcon className="size-4" />
          Back to Appointments
        </button>
        <h2 className={`${portalPageTitle} mt-3`}>Book Appointment</h2>
      </div>

      <div className={`${portalGlassPanel} p-4`}>
        <BookingFormBody {...props} />
      </div>
    </div>
  );
}
