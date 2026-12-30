'use client';

import { useEffect, useId, useRef } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { AppointmentStatusBadge } from '@/shared/layout/portal/appointment-status-badge';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import { portalGlassPanel, portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { ChevronLeftIcon, CloseIcon } from '@/shared/ui/icons';
import { APPOINTMENT_TYPE_LABELS } from '@/shared/utils/appointment-meta';
import { formatLongDate } from '@/shared/utils/format-date';
import type { DeskAppointmentRecord } from '../types/desk-appointments.types';

const LABEL_CLASS = 'text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase';
const SECTION_CLASS = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

function AppointmentDetailsBody({
  locale,
  appointment,
}: {
  locale: Locale;
  appointment: DeskAppointmentRecord;
}) {
  return (
    <div className="space-y-5">
      {/* Status & Purpose Summary */}
      <div className="border-b border-white/10 pb-4">
        <AppointmentStatusBadge status={appointment.status} />
        <h3 className="mt-2.5 text-lg font-semibold text-white">{appointment.purpose}</h3>
        <p className="mt-0.5 text-xs font-medium text-white/65">
          {APPOINTMENT_TYPE_LABELS[appointment.type]} · {appointment.branchName}
        </p>
      </div>

      {/* Member Information */}
      <section className="space-y-2.5">
        <p className={SECTION_CLASS}>Member</p>
        <div className="flex items-center justify-between gap-3 border border-white/15 bg-black/40 p-3">
          <div className="flex min-w-0 items-center gap-3">
            <PortalAvatar
              name={appointment.memberName}
              avatarUrl={appointment.memberAvatarUrl}
              sizeClass="size-10"
              className="border-white/20 bg-white/10 text-white"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{appointment.memberName}</p>
              <p className="text-brand-400 font-mono text-xs font-medium">
                {appointment.memberCode} ·{' '}
                <span className="text-white/65">{appointment.memberPhone}</span>
              </p>
            </div>
          </div>
          <MembershipStatusFlag status={appointment.memberMembershipStatus} />
        </div>
      </section>

      {/* Trainer & Schedule */}
      <section className="space-y-2.5">
        <p className={SECTION_CLASS}>Trainer &amp; Schedule</p>
        <div className="grid grid-cols-1 gap-3 border border-white/15 bg-black/40 p-3.5 sm:grid-cols-2">
          <div>
            <p className={LABEL_CLASS}>Assigned trainer</p>
            <div className="mt-1 flex items-center gap-2.5">
              <PortalAvatar
                name={appointment.trainerName}
                avatarUrl={appointment.trainerAvatarUrl}
                sizeClass="size-8"
                className="border-white/20 bg-zinc-900 text-white"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{appointment.trainerName}</p>
                <p className="truncate text-xs text-white/55">{appointment.trainerSpecialty}</p>
              </div>
            </div>
          </div>

          <div>
            <p className={LABEL_CLASS}>Date &amp; time</p>
            <p className="mt-1 text-sm font-medium text-white">
              {formatLongDate(appointment.date, locale)}
            </p>
            <p className="font-mono text-xs text-white/75 tabular-nums">
              {appointment.startTime}–{appointment.endTime} · {appointment.branchName}
            </p>
          </div>
        </div>
      </section>

      {appointment.cancellationReason && (
        <div className="border border-rose-400/35 bg-rose-500/10 p-3">
          <p className={LABEL_CLASS}>Cancellation note</p>
          <p className="mt-1 text-sm text-rose-100">{appointment.cancellationReason}</p>
        </div>
      )}

      <div className="border-t border-white/10 pt-4 text-xs text-white/55">
        <p>
          Booked by <span className="text-white/80">{appointment.bookedBy}</span>. Scheduled
          appointments can only be confirmed, declined, or cancelled by the assigned trainer or
          member.
        </p>
      </div>
    </div>
  );
}

/**
 * Large screen (`md+`): right-anchored read-only side panel for Appointment Details.
 */
export function AppointmentDetailsSidePanel({
  open,
  locale,
  appointment,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  appointment: DeskAppointmentRecord | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && appointment && !dialog.open) dialog.showModal();
    if ((!open || !appointment) && dialog.open) dialog.close();
  }, [open, appointment]);

  if (!open || !appointment) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="font-display border-t-brand-400 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[33rem] overflow-hidden border-t-2 border-l border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
        <h2 id={titleId} className="font-heading text-xl font-semibold tracking-[0.02em] uppercase">
          Appointment Details
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close appointment details"
          className="focus-visible:outline-brand-400 grid size-9 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <AppointmentDetailsBody locale={locale} appointment={appointment} />
      </div>
    </dialog>
  );
}

/**
 * Small screen (`< md`): full-page read-only view for Appointment Details without a modal wrapper.
 */
export function AppointmentDetailsFullPage({
  locale,
  appointment,
  onClose,
}: {
  locale: Locale;
  appointment: DeskAppointmentRecord;
  onClose: () => void;
}) {
  return (
    <div className="space-y-4 py-1">
      <div>
        <button
          type="button"
          onClick={onClose}
          className="focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white focus-visible:outline-2"
        >
          <ChevronLeftIcon className="size-4" />
          Back to Appointments
        </button>
        <h2 className={`${portalPageTitle} mt-3`}>Appointment Details</h2>
      </div>

      <div className={`${portalGlassPanel} p-4`}>
        <AppointmentDetailsBody locale={locale} appointment={appointment} />
      </div>
    </div>
  );
}
