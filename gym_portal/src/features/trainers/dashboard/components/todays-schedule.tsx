import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { CalendarIcon, ChevronRightIcon, ClockIcon, MapPinIcon } from '@/shared/ui/icons';
import type {
  AppointmentStatus,
  AppointmentType,
  TrainerAppointment,
} from '../types/trainer-dashboard.types';

const TYPE_LABELS: Record<AppointmentType, string> = {
  TRAINING_SESSION: 'Training Session',
  ASSESSMENT: 'Assessment',
  CONSULTATION: 'Consultation',
};

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string; isUpcoming: boolean }
> = {
  CONFIRMED: {
    label: 'Confirmed',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    isUpcoming: true,
  },
  PENDING_CONFIRMATION: {
    label: 'Pending Confirmation',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    isUpcoming: true,
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-700',
    isUpcoming: false,
  },
  DECLINED: {
    label: 'Declined',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-600',
    isUpcoming: false,
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-600',
    isUpcoming: false,
  },
  NO_SHOW: {
    label: 'No-show',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    isUpcoming: false,
  },
};

export function TodaysSchedule({
  locale,
  appointments,
}: {
  locale: Locale;
  appointments: TrainerAppointment[];
}) {
  return (
    <section
      aria-labelledby="todays-schedule-heading"
      className="rounded-xl border border-zinc-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 sm:px-6">
        <div>
          <h3
            id="todays-schedule-heading"
            className="text-base font-bold tracking-tight text-zinc-950"
          >
            Today&apos;s Schedule
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Chronological appointments scheduled across your branches today.
          </p>
        </div>
        <Link
          href={`/${locale}/trainer/schedule?tab=sessions`}
          className="text-brand-700 hover:text-brand-800 focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded text-xs font-semibold hover:underline focus-visible:outline-2"
        >
          <span>View Full Schedule</span>
          <ChevronRightIcon className="size-3.5" />
        </Link>
      </div>

      {appointments.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500">
            <CalendarIcon className="size-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-zinc-900">No appointments today</p>
          <p className="mt-1 text-xs text-zinc-500">
            Your calendar is clear for today. Check your weekly schedule for upcoming sessions.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {appointments.map((apt) => {
            const status = STATUS_META[apt.status];
            return (
              <li
                key={apt.id}
                className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
                  status.isUpcoming ? 'bg-white' : 'bg-zinc-50/70'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                  <div
                    className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-center font-mono text-xs tabular-nums ${
                      status.isUpcoming
                        ? 'border-brand-500/25 bg-brand-400/10 text-brand-800 font-bold'
                        : 'border-zinc-200 bg-zinc-100 text-zinc-500 font-medium'
                    }`}
                  >
                    {apt.startTime}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`truncate text-sm font-semibold ${
                          status.isUpcoming ? 'text-zinc-950' : 'text-zinc-600'
                        }`}
                      >
                        {apt.memberName}
                      </p>
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                        {TYPE_LABELS[apt.type]}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <ClockIcon className="size-3.5 text-zinc-400" />
                        <span>
                          {apt.startTime} – {apt.endTime}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPinIcon className="size-3.5 text-zinc-400" />
                        <span>{apt.branchName}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                  >
                    {status.label}
                  </span>
                  <Link
                    href={`/${locale}/trainer/schedule?tab=appointments&appointmentId=${encodeURIComponent(apt.id)}`}
                    className="focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus-visible:outline-2"
                  >
                    <span>Details</span>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
