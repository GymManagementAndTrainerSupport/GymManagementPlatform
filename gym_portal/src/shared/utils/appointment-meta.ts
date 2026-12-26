/**
 * Shared appointment types, status metadata, and time-interval rules aligned with SRS v2.0
 * Module 8 (FR-APT-01..07) and reused across Trainer Schedule and Member Appointments.
 */

export type AppointmentType = 'TRAINING_SESSION' | 'ASSESSMENT' | 'CONSULTATION';

export type AppointmentStatus =
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'NO_SHOW';

export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  TRAINING_SESSION: 'Training Session',
  ASSESSMENT: 'Assessment',
  CONSULTATION: 'Consultation',
};

export const ACTIVE_APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'PENDING_CONFIRMATION',
  'CONFIRMED',
];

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

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function toTimeMinutes(hhmm: string): number {
  const match = TIME_RE.exec(hhmm.trim());
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function timeIntervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = toTimeMinutes(startA);
  const a2 = toTimeMinutes(endA);
  const b1 = toTimeMinutes(startB);
  const b2 = toTimeMinutes(endB);
  if ([a1, a2, b1, b2].some(Number.isNaN)) return false;
  return a1 < b2 && b1 < a2;
}

export function timeIntervalContains(
  outerStart: string,
  outerEnd: string,
  innerStart: string,
  innerEnd: string
): boolean {
  const o1 = toTimeMinutes(outerStart);
  const o2 = toTimeMinutes(outerEnd);
  const i1 = toTimeMinutes(innerStart);
  const i2 = toTimeMinutes(innerEnd);
  if ([o1, o2, i1, i2].some(Number.isNaN)) return false;
  return o1 <= i1 && i2 <= o2;
}

/**
 * Returns true if the scheduled date+startTime has not started relative to `referenceDate`
 * (using UTC calendar + HH:mm comparison matching mock ISO schedules).
 */
export function isBeforeAppointmentStart(
  dateIso: string,
  startTime: string,
  referenceDate: Date = new Date()
): boolean {
  const todayIso = referenceDate.toISOString().slice(0, 10);
  if (dateIso > todayIso) return true;
  if (dateIso < todayIso) return false;
  const nowMinutes = referenceDate.getUTCHours() * 60 + referenceDate.getUTCMinutes();
  const startMinutes = toTimeMinutes(startTime);
  return !Number.isNaN(startMinutes) && startMinutes > nowMinutes;
}
