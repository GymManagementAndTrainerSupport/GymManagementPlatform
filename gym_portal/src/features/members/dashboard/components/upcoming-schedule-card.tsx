import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { portalInteractiveCard } from '@/shared/layout/portal/portal-styles';
import { formatMemberShortDate } from '../lib/format-date';
import type {
  MemberAppointmentStatus,
  MemberUpcomingAppointmentRecord,
} from '../types/member-dashboard.types';

const APPOINTMENT_STATUS_BADGES: Record<
  MemberAppointmentStatus,
  { label: string; badgeClass: string }
> = {
  CONFIRMED: {
    label: 'Confirmed',
    badgeClass: 'border-brand-400/35 bg-brand-400/15 text-brand-300',
  },
  PENDING_CONFIRMATION: {
    label: 'Pending',
    badgeClass: 'border-amber-300/40 bg-amber-400/15 text-amber-200',
  },
};

export function UpcomingScheduleCard({
  locale,
  appointment,
}: {
  locale: Locale;
  appointment: MemberUpcomingAppointmentRecord | null;
}) {
  const scheduleHref = appointment
    ? `/${locale}/member/appointments`
    : `/${locale}/member/appointments?tab=booking`;

  return (
    <Link
      href={scheduleHref}
      aria-label={appointment ? `Upcoming Schedule: ${appointment.title}` : 'Upcoming Schedule'}
      className={`${portalInteractiveCard} flex flex-col justify-between md:col-span-2 lg:col-span-1`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium tracking-[0.04em] text-white/80 uppercase">
          Upcoming Schedule
        </span>
        {appointment && (
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${APPOINTMENT_STATUS_BADGES[appointment.status].badgeClass}`}
          >
            {APPOINTMENT_STATUS_BADGES[appointment.status].label}
          </span>
        )}
      </div>

      {appointment ? (
        <div className="mt-4">
          <p className="text-lg font-semibold tracking-tight text-white">{appointment.title}</p>
          <p className="mt-1.5 text-xs font-medium text-white tabular-nums">
            {formatMemberShortDate(appointment.scheduledDate)} · {appointment.startTime}–
            {appointment.endTime}
          </p>
          <p className="mt-1 text-xs text-white/70">
            Coach {appointment.trainerName} · {appointment.branchName}
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm font-semibold text-white">No upcoming sessions</p>
          <p className="mt-1 text-xs text-white/65">Book a coaching session</p>
        </div>
      )}
    </Link>
  );
}
