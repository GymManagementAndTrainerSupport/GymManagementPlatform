'use client';

import type { Locale } from '@/shared/i18n/config';
import { AppointmentStatusBadge } from '@/shared/layout/portal/appointment-status-badge';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { APPOINTMENT_TYPE_LABELS } from '@/shared/utils/appointment-meta';
import { formatShortDate } from '@/shared/utils/format-date';
import type { DeskAppointmentRecord } from '../types/desk-appointments.types';

/**
 * Desktop: scan-friendly front-desk appointments table.
 * Mobile: compact interactive appointment cards.
 */
export function AppointmentsTable({
  locale,
  appointments,
  onSelectAppointment,
}: {
  locale: Locale;
  appointments: DeskAppointmentRecord[];
  onSelectAppointment: (appointment: DeskAppointmentRecord) => void;
}) {
  const head = portalTableClasses.headCell;
  const cell = portalTableClasses.bodyCell;

  return (
    <div>
      <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase 2xl:whitespace-nowrap">
            <th scope="col" className={`${head} px-3.5`}>
              Member
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Assigned trainer
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Date &amp; time
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Purpose
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Status
            </th>
            <th scope="col" className={`${head} w-10 px-3.5 text-right`}>
              <span className="sr-only">Open appointment details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((apt) => (
            <tr
              key={apt.id}
              onClick={() => onSelectAppointment(apt)}
              className="group cursor-pointer"
            >
              <td className={`${cell} px-3.5 py-3`}>
                <div className="flex items-center gap-3">
                  <PortalAvatar
                    name={apt.memberName}
                    avatarUrl={apt.memberAvatarUrl}
                    sizeClass="size-9"
                    className="border-white/20 bg-white/10 text-white"
                  />
                  <div className="min-w-0">
                    <p className="group-hover:text-brand-300 truncate text-sm font-semibold text-white">
                      {apt.memberName}
                    </p>
                    <p className="text-brand-400 font-mono text-xs font-medium tracking-wide">
                      {apt.memberCode}
                    </p>
                  </div>
                </div>
              </td>

              <td className={`${cell} px-2.5 py-3`}>
                <p className="text-sm font-medium text-white/90">{apt.trainerName}</p>
                <p className="text-xs text-white/55">{apt.branchName}</p>
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap tabular-nums`}>
                <p className="text-sm font-medium text-white/90">
                  {formatShortDate(apt.date, locale)}
                </p>
                <p className="font-mono text-xs text-white/60">
                  {apt.startTime}–{apt.endTime}
                </p>
              </td>

              <td className={`${cell} max-w-[16rem] px-2.5 py-3`}>
                <p className="text-xs font-semibold tracking-wide text-white/65 uppercase">
                  {APPOINTMENT_TYPE_LABELS[apt.type]}
                </p>
                <p className="mt-0.5 truncate text-sm text-white/90">{apt.purpose}</p>
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <AppointmentStatusBadge status={apt.status} />
              </td>

              <td className={`${cell} w-10 px-3.5 py-3 text-right`}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectAppointment(apt);
                  }}
                  aria-label={`View appointment details for ${apt.memberName}`}
                  className="focus-visible:outline-brand-400 grid size-7 place-items-center text-white/55 transition-transform group-hover:translate-x-0.5 group-hover:text-white focus-visible:outline-2"
                >
                  <ChevronRightIcon className="size-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-2.5 md:hidden">
        {appointments.map((apt) => (
          <li key={apt.id}>
            <button
              type="button"
              onClick={() => onSelectAppointment(apt)}
              className="focus-visible:outline-brand-400 flex w-full items-start justify-between gap-3 border border-white/15 bg-black/45 px-3.5 py-3 text-left transition-colors hover:border-white/25 hover:bg-black/60 focus-visible:outline-2"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <PortalAvatar
                  name={apt.memberName}
                  avatarUrl={apt.memberAvatarUrl}
                  sizeClass="size-10 shrink-0"
                  className="border-white/20 bg-white/10 text-white"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="truncate text-sm font-semibold text-white">
                      {apt.memberName}
                    </span>
                    <AppointmentStatusBadge status={apt.status} />
                  </div>
                  <p className="text-brand-400 mt-0.5 font-mono text-xs font-medium">
                    {apt.memberCode}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-white/85">
                    {formatShortDate(apt.date, locale)} · {apt.startTime}–{apt.endTime} ·{' '}
                    {apt.trainerName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-white/60">
                    {APPOINTMENT_TYPE_LABELS[apt.type]} — {apt.purpose}
                  </p>
                </div>
              </div>
              <ChevronRightIcon className="mt-2 size-4 shrink-0 text-white/45" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
