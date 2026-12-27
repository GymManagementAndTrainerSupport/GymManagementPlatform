'use client';

import type { Locale } from '@/shared/i18n/config';
import { AppointmentStatusBadge } from '@/shared/layout/portal/appointment-status-badge';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { portalPrimaryButton } from '@/shared/layout/portal/portal-styles';
import { APPOINTMENT_TYPE_LABELS } from '@/shared/utils/appointment-meta';
import { ChevronRightIcon, PlusIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import type { MemberAppointmentRecord } from '../types/member-appointments.types';

export function AppointmentsList({
  locale,
  appointments,
  mode,
  onSelect,
  onOpenBooking,
}: {
  locale: Locale;
  appointments: MemberAppointmentRecord[];
  mode: 'upcoming' | 'past';
  onSelect: (appointment: MemberAppointmentRecord) => void;
  onOpenBooking?: () => void;
}) {
  if (appointments.length === 0) {
    return (
      <div className="rounded border border-dashed border-white/20 bg-black/30 px-4 py-10 text-center">
        <p className="text-sm font-semibold text-white">
          {mode === 'upcoming'
            ? 'No upcoming appointments scheduled'
            : 'No past appointments match this filter'}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-xs text-white/65">
          {mode === 'upcoming'
            ? 'Book a training session, assessment, or consultation with one of your assigned trainers.'
            : 'Completed, cancelled, or declined appointments will appear here.'}
        </p>
        {mode === 'upcoming' && onOpenBooking && (
          <button
            type="button"
            onClick={onOpenBooking}
            className={`${portalPrimaryButton} mt-4 h-9 rounded px-3 text-xs`}
          >
            <PlusIcon className="size-3.5" />
            Book Appointment
          </button>
        )}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-white/10 border-t border-b border-white/10">
      {appointments.map((apt, idx) => {
        const isNextUp = mode === 'upcoming' && idx === 0;
        const dateLabel = formatShortDate(apt.date, locale).replace(/,\s*\d{4}$/, '');

        return (
          <li key={apt.id}>
            <button
              type="button"
              onClick={() => onSelect(apt)}
              className="focus-visible:outline-brand-400 group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-3 rounded px-2 py-3.5 text-left hover:bg-white/[0.04] focus-visible:outline-2 motion-safe:transition-colors sm:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                <PortalAvatar
                  name={apt.trainerName}
                  avatarUrl={apt.trainerAvatarUrl}
                  sizeClass="size-11"
                  className="border-white/20 bg-zinc-900 text-white"
                />

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white sm:text-base">
                      {apt.title}
                    </p>
                    {isNextUp && (
                      <span className="border-brand-400/40 bg-brand-400/15 text-brand-300 rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
                        Next Up
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/70 tabular-nums">
                    <span className="font-medium text-white/85">{apt.trainerName}</span>
                    <span aria-hidden="true" className="text-white/35">
                      ·
                    </span>
                    <span>
                      {dateLabel}, {apt.startTime}–{apt.endTime}
                    </span>
                    <span aria-hidden="true" className="text-white/35">
                      ·
                    </span>
                    <span className="truncate">
                      {APPOINTMENT_TYPE_LABELS[apt.type]} · {apt.branchName}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <AppointmentStatusBadge status={apt.status} />
                <ChevronRightIcon
                  strokeWidth={2}
                  className="group-hover:text-brand-300 size-5 shrink-0 text-white/65 group-hover:translate-x-0.5 motion-safe:transition-all sm:size-6"
                />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
