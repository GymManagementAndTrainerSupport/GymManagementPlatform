import type {
  AppointmentStatus,
  AppointmentType,
} from '../../dashboard/types/trainer-dashboard.types';

export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  TRAINING_SESSION: 'Training Session',
  ASSESSMENT: 'Assessment',
  CONSULTATION: 'Consultation',
};

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; dot: string; textClass: string; isActive: boolean }
> = {
  CONFIRMED: {
    label: 'Confirmed',
    dot: 'bg-brand-400',
    textClass: 'text-white',
    isActive: true,
  },
  PENDING_CONFIRMATION: {
    label: 'Pending Confirmation',
    dot: 'bg-amber-300',
    textClass: 'text-amber-100',
    isActive: true,
  },
  COMPLETED: {
    label: 'Completed',
    dot: 'bg-white/45',
    textClass: 'text-white/70',
    isActive: false,
  },
  DECLINED: {
    label: 'Declined',
    dot: 'bg-rose-400',
    textClass: 'text-white/60',
    isActive: false,
  },
  CANCELLED: {
    label: 'Cancelled',
    dot: 'bg-white/30',
    textClass: 'text-white/55',
    isActive: false,
  },
  NO_SHOW: {
    label: 'No-show',
    dot: 'bg-rose-400',
    textClass: 'text-rose-200',
    isActive: false,
  },
};

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const meta = APPOINTMENT_STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-2 text-xs whitespace-nowrap text-white/85">
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

const fullDateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const shortDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

export const formatIsoDateFull = (isoDate: string) =>
  fullDateFormat.format(new Date(`${isoDate}T12:00:00Z`));

export const formatIsoDateShort = (isoDate: string) =>
  shortDateFormat.format(new Date(`${isoDate}T12:00:00Z`));

export const primaryButton =
  'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
