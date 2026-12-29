import { type DayOfWeek, dayOfWeekFromIsoDate } from '@/shared/utils/calendar-week';

/**
 * Shared appointment types, status metadata, and time-interval rules aligned with SRS v2.0
 * Module 8 (FR-APT-01..07) and reused across Trainer, Member, and Receptionist portals.
 */

export type AppointmentType = 'TRAINING_SESSION' | 'ASSESSMENT' | 'CONSULTATION';

export type AppointmentStatus =
  'PENDING_CONFIRMATION' | 'CONFIRMED' | 'COMPLETED' | 'DECLINED' | 'CANCELLED' | 'NO_SHOW';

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

export type FreeSlotOption = {
  startTime: string;
  endTime: string;
};

export type AppointmentAvailabilityWindow = {
  dayOfWeek: DayOfWeek;
  branchName: string;
  startTime: string;
  endTime: string;
};

export type AppointmentInterval = {
  date: string;
  startTime: string;
  endTime: string;
  status?: AppointmentStatus;
};

export const APPOINTMENT_DURATION_OPTIONS = [
  { minutes: 30, label: '30 min' },
  { minutes: 45, label: '45 min' },
  { minutes: 60, label: '1 hr' },
  { minutes: 90, label: '1.5 hrs' },
  { minutes: 120, label: '2 hrs' },
] as const;

export const DEFAULT_DURATION_BY_TYPE: Record<AppointmentType, number> = {
  TRAINING_SESSION: 60,
  ASSESSMENT: 30,
  CONSULTATION: 45,
};

export function formatMinutesToTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Generates bookable future slots of `durationMinutes` within trainer availability windows
 * for `(dateIso, branchName)`, excluding trainer busy intervals, active member intervals,
 * and optional branch opening hours.
 */
export function generateFreeAppointmentSlots(args: {
  availabilityWindows: AppointmentAvailabilityWindow[];
  trainerBusySlots: AppointmentInterval[];
  memberBusySlots: AppointmentInterval[];
  dateIso: string;
  branchName: string;
  durationMinutes?: number;
  referenceDate?: Date;
  branchOpenTime?: string;
  branchCloseTime?: string;
}): FreeSlotOption[] {
  const durationMinutes = args.durationMinutes ?? 60;
  const referenceDate = args.referenceDate ?? new Date();
  const dow = dayOfWeekFromIsoDate(args.dateIso);
  if (dow === null || durationMinutes < 15 || durationMinutes > 240) return [];

  const windows = args.availabilityWindows.filter(
    (w) => w.dayOfWeek === dow && w.branchName === args.branchName
  );
  if (windows.length === 0) return [];

  const todayIso = referenceDate.toISOString().slice(0, 10);
  if (args.dateIso < todayIso) return [];

  const stepMinutes = durationMinutes % 60 === 0 ? 60 : 30;
  const slots: FreeSlotOption[] = [];

  for (const win of windows) {
    const startMins = toTimeMinutes(win.startTime);
    const endMins = toTimeMinutes(win.endTime);
    if (Number.isNaN(startMins) || Number.isNaN(endMins)) continue;

    for (let cursor = startMins; cursor + durationMinutes <= endMins; cursor += stepMinutes) {
      const startTime = formatMinutesToTime(cursor);
      const endTime = formatMinutesToTime(cursor + durationMinutes);

      if (!isBeforeAppointmentStart(args.dateIso, startTime, referenceDate)) continue;

      if (
        args.branchOpenTime &&
        args.branchCloseTime &&
        !timeIntervalContains(args.branchOpenTime, args.branchCloseTime, startTime, endTime)
      ) {
        continue;
      }

      const overlapsTrainer = args.trainerBusySlots.some(
        (b) =>
          b.date === args.dateIso &&
          (!b.status || ACTIVE_APPOINTMENT_STATUSES.includes(b.status)) &&
          timeIntervalsOverlap(startTime, endTime, b.startTime, b.endTime)
      );
      if (overlapsTrainer) continue;

      const overlapsMember = args.memberBusySlots.some(
        (apt) =>
          apt.date === args.dateIso &&
          (!apt.status || ACTIVE_APPOINTMENT_STATUSES.includes(apt.status)) &&
          timeIntervalsOverlap(startTime, endTime, apt.startTime, apt.endTime)
      );
      if (overlapsMember) continue;

      slots.push({ startTime, endTime });
    }
  }

  return slots;
}
