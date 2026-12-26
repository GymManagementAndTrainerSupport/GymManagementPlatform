'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  portalField,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { APPOINTMENT_TYPE_LABELS, toTimeMinutes } from '@/shared/utils/appointment-meta';
import { addDaysIso } from '@/shared/utils/calendar-week';
import { CloseIcon } from '@/shared/ui/icons';
import {
  APPOINTMENT_DURATION_OPTIONS,
  DEFAULT_DURATION_BY_TYPE,
  getAvailableSlotsForDate,
} from '../lib/appointment-rules';
import type {
  AppointmentType,
  AssignedTrainerOption,
  BookAppointmentInput,
  MemberAppointmentRecord,
  RescheduleAppointmentInput,
} from '../types/member-appointments.types';

const TYPES: AppointmentType[] = ['TRAINING_SESSION', 'ASSESSMENT', 'CONSULTATION'];

export function BookAppointmentModal({
  open,
  todayDate,
  hasActiveMembership,
  trainers,
  existingAppointments,
  rescheduling,
  pending,
  errorMessage,
  onClose,
  onBook,
  onReschedule,
}: {
  open: boolean;
  todayDate: string;
  hasActiveMembership: boolean;
  trainers: AssignedTrainerOption[];
  existingAppointments: MemberAppointmentRecord[];
  rescheduling: MemberAppointmentRecord | null;
  pending: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onBook: (input: BookAppointmentInput) => void;
  onReschedule: (input: RescheduleAppointmentInput) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isReschedule = rescheduling !== null;

  const [trainerId, setTrainerId] = useState(
    rescheduling?.trainerId ?? trainers[0]?.id ?? ''
  );
  const [type, setType] = useState<AppointmentType>(
    rescheduling?.type ?? 'TRAINING_SESSION'
  );
  const initialDuration = rescheduling
    ? Math.max(
        30,
        toTimeMinutes(rescheduling.endTime) - toTimeMinutes(rescheduling.startTime) || 60
      )
    : DEFAULT_DURATION_BY_TYPE.TRAINING_SESSION;
  const [durationMinutes, setDurationMinutes] = useState<number>(initialDuration);
  const [durationTouched, setDurationTouched] = useState<boolean>(isReschedule);

  const selectedTrainer =
    trainers.find((t) => t.id === trainerId) ?? trainers[0] ?? null;

  const [branchName, setBranchName] = useState(
    rescheduling?.branchName ?? selectedTrainer?.branchNames[0] ?? 'Bole Main Branch'
  );
  const [date, setDate] = useState(
    rescheduling?.date ?? addDaysIso(todayDate, 2)
  );
  const [memberNote, setMemberNote] = useState(rescheduling?.memberNote ?? '');

  const availableSlots = useMemo(() => {
    if (!selectedTrainer) return [];
    return getAvailableSlotsForDate(
      selectedTrainer,
      date,
      branchName,
      existingAppointments,
      rescheduling?.id,
      new Date(`${todayDate}T00:00:00.000Z`),
      durationMinutes
    );
  }, [
    selectedTrainer,
    date,
    branchName,
    existingAppointments,
    rescheduling?.id,
    todayDate,
    durationMinutes,
  ]);

  const [selectedSlotKey, setSelectedSlotKey] = useState<string>('');
  const activeSlot =
    availableSlots.find((s) => `${s.startTime}-${s.endTime}` === selectedSlotKey) ??
    availableSlots[0] ??
    null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  const handleTrainerChange = (nextId: string) => {
    setTrainerId(nextId);
    const nextTrainer = trainers.find((t) => t.id === nextId);
    if (nextTrainer && !nextTrainer.branchNames.includes(branchName)) {
      setBranchName(nextTrainer.branchNames[0] ?? '');
    }
    setSelectedSlotKey('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeSlot || !selectedTrainer) return;

    if (isReschedule && rescheduling) {
      onReschedule({
        appointmentId: rescheduling.id,
        date,
        startTime: activeSlot.startTime,
        endTime: activeSlot.endTime,
        branchName,
        memberNote,
      });
    } else {
      onBook({
        trainerId: selectedTrainer.id,
        type,
        date,
        startTime: activeSlot.startTime,
        endTime: activeSlot.endTime,
        branchName,
        memberNote,
      });
    }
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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded border border-white/20 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3.5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-white">
              {isReschedule ? 'Reschedule Appointment' : 'Book Appointment'}
            </h2>
            <p className="mt-0.5 text-xs text-white/65">
              Demo request using sample trainer availability — awaits trainer confirmation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close modal"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {!hasActiveMembership && (
            <p
              role="alert"
              className="rounded border border-rose-300/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              An active gym membership is required to request or reschedule appointments.
            </p>
          )}

          {/* Trainer selection (or fixed assigned trainer when rescheduling) */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-white/80">Assigned Trainer</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {trainers.map((t) => {
                const active = t.id === trainerId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={isReschedule}
                    aria-pressed={active}
                    onClick={() => handleTrainerChange(t.id)}
                    className={`focus-visible:outline-brand-400 flex items-center gap-2.5 rounded border p-2.5 text-left focus-visible:outline-2 disabled:cursor-default motion-safe:transition-colors ${
                      active
                        ? 'border-brand-400/50 bg-brand-400/15 text-white'
                        : 'border-white/15 bg-black/30 text-white/75 hover:border-white/30'
                    }`}
                  >
                    <PortalAvatar
                      name={t.fullName}
                      avatarUrl={t.avatarUrl}
                      sizeClass="size-8"
                      className="border-white/20 bg-zinc-900 text-white"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{t.fullName}</p>
                      <p className="truncate text-[10px] text-white/60">{t.specialty}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {!isReschedule && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-white/80">Session Type</p>
              <div className="grid grid-cols-3 gap-1.5">
                {TYPES.map((item) => {
                  const active = item === type;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setType(item);
                        if (!durationTouched) {
                          setDurationMinutes(DEFAULT_DURATION_BY_TYPE[item]);
                          setSelectedSlotKey('');
                        }
                      }}
                      className={`focus-visible:outline-brand-400 rounded border px-2 py-2 text-xs font-medium focus-visible:outline-2 motion-safe:transition-colors ${
                        active
                          ? 'border-brand-400/50 bg-brand-400/15 text-brand-200'
                          : 'border-white/15 bg-black/30 text-white/75 hover:border-white/30'
                      }`}
                    >
                      {APPOINTMENT_TYPE_LABELS[item]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-medium text-white/80">Session Duration</p>
            <div className="grid grid-cols-5 gap-1.5">
              {APPOINTMENT_DURATION_OPTIONS.map((opt) => {
                const active = opt.minutes === durationMinutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setDurationTouched(true);
                      setDurationMinutes(opt.minutes);
                      setSelectedSlotKey('');
                    }}
                    className={`focus-visible:outline-brand-400 rounded border px-1.5 py-1.5 text-xs font-medium focus-visible:outline-2 motion-safe:transition-colors ${
                      active
                        ? 'border-brand-400/50 bg-brand-400/15 text-brand-200'
                        : 'border-white/15 bg-black/30 text-white/75 hover:border-white/30'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="apt-branch" className="block text-xs font-medium text-white/80">
                Branch
              </label>
              <select
                id="apt-branch"
                value={branchName}
                onChange={(e) => {
                  setBranchName(e.target.value);
                  setSelectedSlotKey('');
                }}
                className={`${portalField} mt-1 w-full rounded px-2.5`}
              >
                {(selectedTrainer?.branchNames ?? []).map((b) => (
                  <option key={b} value={b} className="bg-zinc-950 text-white">
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="apt-date" className="block text-xs font-medium text-white/80">
                Date
              </label>
              <input
                id="apt-date"
                type="date"
                min={todayDate}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedSlotKey('');
                }}
                className={`${portalField} mt-1 w-full rounded px-3`}
                required
              />
            </div>
          </div>

          {/* Available Free Demo Slots */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-white/80">
              Free Demo Slots ({availableSlots.length} open)
            </p>
            {availableSlots.length === 0 ? (
              <p className="rounded border border-dashed border-white/20 bg-black/30 px-3 py-3 text-xs text-white/65">
                No free {durationMinutes}-minute demo slots match{' '}
                {selectedTrainer?.fullName ?? 'this trainer'} at {branchName} on this date. Try a
                shorter duration, another day, or another branch.
              </p>
            ) : (
              <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                {availableSlots.map((slot) => {
                  const key = `${slot.startTime}-${slot.endTime}`;
                  const active =
                    activeSlot !== null &&
                    activeSlot.startTime === slot.startTime &&
                    activeSlot.endTime === slot.endTime;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedSlotKey(key)}
                      className={`focus-visible:outline-brand-400 rounded border px-2.5 py-2 font-mono text-xs focus-visible:outline-2 motion-safe:transition-colors ${
                        active
                          ? 'border-brand-400/60 bg-brand-400/20 font-semibold text-white'
                          : 'border-white/15 bg-black/30 text-white/75 hover:border-white/30'
                      }`}
                    >
                      {slot.startTime}–{slot.endTime}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="apt-note" className="block text-xs font-medium text-white/80">
              Note for Trainer (optional)
            </label>
            <input
              id="apt-note"
              type="text"
              maxLength={240}
              value={memberNote}
              onChange={(e) => setMemberNote(e.target.value)}
              placeholder="e.g. Focus on squat depth and hip mobility"
              className={`${portalField} mt-1 w-full rounded px-3`}
            />
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded border border-rose-300/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              {errorMessage}
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2.5 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={`${portalQuietButton} rounded`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending || !hasActiveMembership || !activeSlot}
            className={`${portalPrimaryButton} rounded`}
          >
            {pending
              ? 'Submitting…'
              : isReschedule
                ? 'Request Reschedule'
                : 'Request Appointment'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
