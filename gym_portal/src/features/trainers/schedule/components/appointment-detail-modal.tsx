'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon } from '@/shared/ui/icons';
import type { AppointmentStatus } from '../../dashboard/types/trainer-dashboard.types';
import { quietButton } from '../../members/components/styles';
import { changeAppointmentStatusAction } from '../actions';
import { isAppointmentEditable } from '../lib/schedule-rules';
import type { ScheduledAppointment } from '../types/trainer-schedule.types';
import {
  APPOINTMENT_TYPE_LABELS,
  AppointmentStatusBadge,
  formatIsoDateFull,
  primaryButton,
} from './schedule-status';

/**
 * Appointment detail dialog: displays member, date, time, type, branch, status, and allowed
 * trainer status transitions + edit trigger.
 */
export function AppointmentDetailModal({
  locale,
  appointment,
  onClose,
  onEdit,
  onUpdated,
}: {
  locale: Locale;
  appointment: ScheduledAppointment;
  onClose: () => void;
  onEdit: (apt: ScheduledAppointment) => void;
  onUpdated: (apt: ScheduledAppointment, notice: string) => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const transition = (status: AppointmentStatus, notice: string) => {
    setError(null);
    startTransition(async () => {
      const result = await changeAppointmentStatusAction({
        locale,
        appointmentId: appointment.id,
        status,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onUpdated(result.appointment, notice);
    });
  };

  const editable = isAppointmentEditable(appointment);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="font-display border-t-brand-400 m-auto mb-0 w-full max-w-none border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/65 backdrop:backdrop-blur-sm sm:mb-auto sm:w-[calc(100%-2rem)] sm:max-w-lg"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
        <div>
          <AppointmentStatusBadge status={appointment.status} />
          <h3 id={titleId} className="mt-2 text-lg font-semibold text-white">
            {appointment.memberName}
          </h3>
          <p className="text-xs text-white/60">{APPOINTMENT_TYPE_LABELS[appointment.type]}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close appointment details"
          className="grid size-9 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <div className="space-y-4 p-5">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Date
            </dt>
            <dd className="mt-0.5 text-white">{formatIsoDateFull(appointment.date)}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Time
            </dt>
            <dd className="mt-0.5 font-mono text-white">
              {appointment.startTime} – {appointment.endTime}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Branch
            </dt>
            <dd className="mt-0.5 text-white">{appointment.branchName}</dd>
          </div>
          {appointment.note && (
            <div className="col-span-2">
              <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                Session Notes
              </dt>
              <dd className="mt-0.5 text-white/85">{appointment.note}</dd>
            </div>
          )}
        </dl>

        {error && (
          <p role="alert" className="border-l-4 border-rose-400 bg-rose-400/10 px-3 py-2 text-xs">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          {editable ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => onEdit(appointment)}
              className={quietButton}
            >
              Reschedule / Edit
            </button>
          ) : (
            <span className="text-xs text-white/50">Finalized appointment</span>
          )}

          <div className="flex flex-wrap gap-2">
            {appointment.status === 'PENDING_CONFIRMATION' && (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => transition('DECLINED', 'Appointment declined.')}
                  className={quietButton}
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => transition('CONFIRMED', 'Appointment confirmed.')}
                  className={primaryButton}
                >
                  Confirm
                </button>
              </>
            )}

            {appointment.status === 'CONFIRMED' && (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => transition('CANCELLED', 'Appointment cancelled.')}
                  className={quietButton}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => transition('NO_SHOW', 'Marked as no-show.')}
                  className={quietButton}
                >
                  No-show
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => transition('COMPLETED', 'Session marked completed.')}
                  className={primaryButton}
                >
                  Mark Completed
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
