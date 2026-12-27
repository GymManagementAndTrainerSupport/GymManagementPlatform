'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { AppointmentStatusBadge } from '@/shared/layout/portal/appointment-status-badge';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import {
  portalField,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { APPOINTMENT_TYPE_LABELS } from '@/shared/utils/appointment-meta';
import { AlertCircleIcon, CloseIcon } from '@/shared/ui/icons';
import { formatLongDate } from '@/shared/utils/format-date';
import { canMemberManageAppointment } from '../lib/appointment-rules';
import type { MemberAppointmentRecord } from '../types/member-appointments.types';

export function AppointmentDetailsModal({
  open,
  locale,
  todayDate,
  appointment,
  pending,
  actionError,
  onClose,
  onReschedule,
  onConfirmCancel,
}: {
  open: boolean;
  locale: Locale;
  todayDate: string;
  appointment: MemberAppointmentRecord | null;
  pending: boolean;
  actionError: string | null;
  onClose: () => void;
  onReschedule: (appointment: MemberAppointmentRecord) => void;
  onConfirmCancel: (appointmentId: string, reason: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open || !appointment) return null;

  const perms = canMemberManageAppointment(appointment, new Date(`${todayDate}T00:00:00.000Z`));

  const handleSubmitCancel = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = cancelReason.trim();
    if (trimmed.length < 3) {
      setLocalError('Please enter a brief cancellation reason (at least 3 characters).');
      return;
    }
    setLocalError(null);
    onConfirmCancel(appointment.id, trimmed);
  };

  const displayError = localError ?? actionError;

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
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-4">
          <div className="min-w-0">
            <AppointmentStatusBadge status={appointment.status} />
            <h2 id={titleId} className="mt-2 text-lg font-semibold text-white">
              {appointment.title}
            </h2>
            <p className="mt-0.5 text-xs text-white/65">
              {APPOINTMENT_TYPE_LABELS[appointment.type]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close appointment details"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        {/* Trainer Info */}
        <div className="mt-4 flex items-center gap-3 border-b border-white/10 pb-4">
          <PortalAvatar
            name={appointment.trainerName}
            avatarUrl={appointment.trainerAvatarUrl}
            sizeClass="size-10"
            className="border-white/20 bg-zinc-900 text-white"
          />
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.06em] text-white/55 uppercase">
              Assigned Trainer
            </p>
            <p className="truncate text-sm font-semibold text-white">{appointment.trainerName}</p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-[11px] font-medium tracking-[0.06em] text-white/55 uppercase">
              Date
            </dt>
            <dd className="mt-1 font-medium text-white">
              {formatLongDate(appointment.date, locale)}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-medium tracking-[0.06em] text-white/55 uppercase">
              Time
            </dt>
            <dd className="mt-1 font-mono text-white">
              {appointment.startTime} – {appointment.endTime}
            </dd>
          </div>

          <div className="col-span-2">
            <dt className="text-[11px] font-medium tracking-[0.06em] text-white/55 uppercase">
              Branch &amp; Location
            </dt>
            <dd className="mt-1 text-white">
              {appointment.branchName} ·{' '}
              <span className="text-white/75">{appointment.locationDetail}</span>
            </dd>
          </div>

          {appointment.trainerInstructions && (
            <div className="col-span-2 rounded border border-white/10 bg-white/[0.03] p-3">
              <dt className="text-brand-300 text-[11px] font-medium tracking-[0.06em] uppercase">
                Trainer Instructions
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-white/85">
                {appointment.trainerInstructions}
              </dd>
            </div>
          )}

          {appointment.memberNote && (
            <div className="col-span-2">
              <dt className="text-[11px] font-medium tracking-[0.06em] text-white/55 uppercase">
                Your Note
              </dt>
              <dd className="mt-1 text-xs text-white/80">{appointment.memberNote}</dd>
            </div>
          )}

          {appointment.cancellationReason && (
            <div className="col-span-2 rounded border border-rose-300/30 bg-rose-500/10 p-3">
              <dt className="text-[11px] font-medium tracking-[0.06em] text-rose-200 uppercase">
                {appointment.status === 'DECLINED' ? 'Decline Reason' : 'Cancellation Reason'}
              </dt>
              <dd className="mt-1 text-xs text-rose-100">{appointment.cancellationReason}</dd>
            </div>
          )}
        </dl>

        {displayError && (
          <p
            role="alert"
            className="mt-4 rounded border border-rose-300/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
          >
            {displayError}
          </p>
        )}

        {cancelling ? (
          <form
            onSubmit={handleSubmitCancel}
            className="mt-5 space-y-3 border-t border-white/15 pt-4"
          >
            <div>
              <label htmlFor="cancel-reason" className="block text-xs font-medium text-white/80">
                Reason for cancellation (required by SRS FR-APT-05)
              </label>
              <input
                id="cancel-reason"
                type="text"
                maxLength={200}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Schedule conflict at work"
                className={`${portalField} mt-1.5 w-full rounded px-3`}
                required
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setCancelling(false);
                  setLocalError(null);
                }}
                className={`${portalQuietButton} h-9 rounded px-3 text-xs`}
              >
                Keep Session
              </button>
              <button
                type="submit"
                disabled={pending}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center rounded border border-rose-300/40 bg-rose-500/25 px-3.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/35 focus-visible:outline-2 disabled:opacity-50"
              >
                {pending ? 'Cancelling…' : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        ) : perms.canReschedule || perms.canCancel ? (
          <div className="mt-5 flex flex-wrap justify-end gap-2.5 border-t border-white/15 pt-4">
            {perms.canCancel && (
              <button
                type="button"
                disabled={pending}
                onClick={() => setCancelling(true)}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center rounded border border-rose-300/35 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 focus-visible:outline-2"
              >
                Cancel Appointment
              </button>
            )}
            {perms.canReschedule && (
              <button
                type="button"
                disabled={pending}
                onClick={() => onReschedule(appointment)}
                className={`${portalPrimaryButton} h-9 rounded px-4 text-xs`}
              >
                Reschedule
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 flex items-start gap-2 rounded border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-white/65">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-white/50" />
            <span>{perms.restrictionReason}</span>
          </div>
        )}
      </div>
    </dialog>
  );
}
