import { AppointmentStatusBadge } from '@/shared/layout/portal/appointment-status-badge';
import {
  APPOINTMENT_STATUS_META,
  APPOINTMENT_TYPE_LABELS,
} from '@/shared/utils/appointment-meta';

export { APPOINTMENT_STATUS_META, APPOINTMENT_TYPE_LABELS, AppointmentStatusBadge };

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
