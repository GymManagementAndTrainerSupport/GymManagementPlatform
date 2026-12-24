'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon } from '@/shared/ui/icons';
import type { AppointmentType } from '../../dashboard/types/trainer-dashboard.types';
import { field, quietButton } from '../../members/components/styles';
import { saveAppointmentAction } from '../actions';
import { validateAppointmentInput } from '../lib/schedule-rules';
import type {
  AppointmentFieldErrors,
  AvailabilitySlot,
  ScheduleMemberOption,
  ScheduledAppointment,
} from '../types/trainer-schedule.types';
import { APPOINTMENT_TYPE_LABELS, primaryButton } from './schedule-status';

const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

/**
 * Dialog form to schedule a new training session or reschedule an existing appointment.
 * Checks assigned-member ownership, working availability windows, and slot conflicts.
 */
export function ScheduleSessionModal({
  locale,
  members,
  branches,
  appointments,
  availability,
  editing,
  defaultDate,
  onClose,
  onSaved,
}: {
  locale: Locale;
  members: ScheduleMemberOption[];
  branches: string[];
  appointments: ScheduledAppointment[];
  availability: AvailabilitySlot[];
  editing: ScheduledAppointment | null;
  defaultDate: string;
  onClose: () => void;
  onSaved: (apt: ScheduledAppointment, isEdit: boolean) => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  const [memberId, setMemberId] = useState(editing?.memberId ?? members[0]?.id ?? '');
  const [type, setType] = useState<AppointmentType>(editing?.type ?? 'TRAINING_SESSION');
  const [date, setDate] = useState(editing?.date ?? defaultDate);
  const [startTime, setStartTime] = useState(editing?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(editing?.endTime ?? '10:00');
  const [branchName, setBranchName] = useState(
    editing?.branchName ?? members[0]?.branchName ?? branches[0] ?? 'Bole Main Branch'
  );
  const [note, setNote] = useState(editing?.note ?? '');
  const [errors, setErrors] = useState<AppointmentFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const handleMemberChange = (nextMemberId: string) => {
    setMemberId(nextMemberId);
    const chosen = members.find((m) => m.id === nextMemberId);
    if (chosen && !editing) setBranchName(chosen.branchName);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { memberId, date, startTime, endTime, type, branchName, note };
    const found = validateAppointmentInput(input, appointments, availability, editing?.id);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage(found.conflict ?? 'Please check the highlighted session details.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveAppointmentAction({
        locale,
        appointmentId: editing?.id ?? null,
        input,
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.errors?.conflict ?? result.message);
        return;
      }
      onSaved(result.appointment, !!editing);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="font-display border-t-brand-400 m-auto mb-0 w-full max-w-none border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/65 backdrop:backdrop-blur-sm sm:mb-auto sm:w-[calc(100%-2rem)] sm:max-w-lg"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
        <div>
          <h3 id={`${id}-title`} className="text-lg font-semibold text-white">
            {editing ? 'Reschedule / Edit Session' : 'Schedule New Session'}
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            Sessions must fall within your available hours and cannot overlap existing bookings.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close session scheduler"
          className="grid size-9 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {message && (
          <p role="alert" className="border-l-4 border-rose-400 bg-rose-400/10 px-3 py-2 text-xs">
            {message}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-member`} className={label}>
              Assigned Member
            </label>
            <select
              id={`${id}-member`}
              value={memberId}
              disabled={!!editing || members.length === 0}
              onChange={(e) => handleMemberChange(e.target.value)}
              className={`${field} w-full px-3`}
            >
              {members.length === 0 ? (
                <option value="">No assigned members</option>
              ) : (
                members.map((m) => (
                  <option key={m.id} value={m.id} className="bg-zinc-900">
                    {m.fullName}
                  </option>
                ))
              )}
            </select>
            {errors?.memberId && <p className="mt-1 text-xs text-rose-200">{errors.memberId}</p>}
          </div>

          <div>
            <label htmlFor={`${id}-type`} className={label}>
              Session Type
            </label>
            <select
              id={`${id}-type`}
              value={type}
              onChange={(e) => setType(e.target.value as AppointmentType)}
              className={`${field} w-full px-3`}
            >
              {(Object.keys(APPOINTMENT_TYPE_LABELS) as AppointmentType[]).map((t) => (
                <option key={t} value={t} className="bg-zinc-900">
                  {APPOINTMENT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${id}-branch`} className={label}>
              Branch
            </label>
            <select
              id={`${id}-branch`}
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className={`${field} w-full px-3`}
            >
              {branches.map((b) => (
                <option key={b} value={b} className="bg-zinc-900">
                  {b}
                </option>
              ))}
            </select>
            {errors?.branchName && (
              <p className="mt-1 text-xs text-rose-200">{errors.branchName}</p>
            )}
          </div>

          <div>
            <label htmlFor={`${id}-date`} className={label}>
              Date
            </label>
            <input
              id={`${id}-date`}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${field} w-full px-3`}
            />
            {errors?.date && <p className="mt-1 text-xs text-rose-200">{errors.date}</p>}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`${id}-start`} className={label}>
                Start
              </label>
              <input
                id={`${id}-start`}
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`${field} w-full px-2.5`}
              />
            </div>
            <div>
              <label htmlFor={`${id}-end`} className={label}>
                End
              </label>
              <input
                id={`${id}-end`}
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={`${field} w-full px-2.5`}
              />
            </div>
            {(errors?.startTime || errors?.endTime) && (
              <p className="col-span-2 text-xs text-rose-200">
                {errors.startTime ?? errors.endTime}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${id}-note`} className={label}>
              Session Notes (optional)
            </label>
            <input
              id={`${id}-note`}
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Focus area, assessment notes, etc."
              className={`${field} w-full px-3`}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
          <button type="button" onClick={onClose} disabled={pending} className={quietButton}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending || members.length === 0}
            className={primaryButton}
          >
            {pending ? 'Saving…' : editing ? 'Save Changes' : 'Schedule Session'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
