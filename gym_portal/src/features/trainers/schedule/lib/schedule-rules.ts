import type { AppointmentStatus } from '../../dashboard/types/trainer-dashboard.types';
import type {
  AppointmentFieldErrors,
  AppointmentInput,
  AvailabilityFieldErrors,
  AvailabilityInput,
  AvailabilitySlot,
  DayOfWeek,
  ScheduledAppointment,
} from '../types/trainer-schedule.types';

export const WEEKDAY_ORDER: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

export const DAY_NAMES: Record<DayOfWeek, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

export const DAY_SHORT_NAMES: Record<DayOfWeek, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
};

export const ACTIVE_APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'PENDING_CONFIRMATION',
  'CONFIRMED',
];

export const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING_CONFIRMATION: ['CONFIRMED', 'DECLINED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
  COMPLETED: [],
  DECLINED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const canTransitionAppointmentStatus = (
  from: AppointmentStatus,
  to: AppointmentStatus
): boolean => APPOINTMENT_TRANSITIONS[from].includes(to);

export const isAppointmentEditable = (apt: Pick<ScheduledAppointment, 'status'>): boolean =>
  ACTIVE_APPOINTMENT_STATUSES.includes(apt.status);

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function toMinutes(hhmm: string): number {
  const match = TIME_RE.exec(hhmm.trim());
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a1 = toMinutes(startA);
  const a2 = toMinutes(endA);
  const b1 = toMinutes(startB);
  const b2 = toMinutes(endB);
  if ([a1, a2, b1, b2].some(Number.isNaN)) return false;
  return a1 < b2 && b1 < a2;
}

export function timeContains(outerStart: string, outerEnd: string, innerStart: string, innerEnd: string): boolean {
  const o1 = toMinutes(outerStart);
  const o2 = toMinutes(outerEnd);
  const i1 = toMinutes(innerStart);
  const i2 = toMinutes(innerEnd);
  if ([o1, o2, i1, i2].some(Number.isNaN)) return false;
  return o1 <= i1 && i2 <= o2;
}

export function dayOfWeekFromIsoDate(isoDate: string): DayOfWeek | null {
  if (!DATE_RE.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getUTCDay() as DayOfWeek;
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/** Returns ISO YYYY-MM-DD dates for Monday..Sunday containing `isoDate`. */
export function weekDatesFor(isoDate: string): string[] {
  const dow = dayOfWeekFromIsoDate(isoDate) ?? 1;
  const offsetFromMonday = dow === 0 ? -6 : 1 - dow;
  const monday = addDaysIso(isoDate, offsetFromMonday);
  return Array.from({ length: 7 }, (_, i) => addDaysIso(monday, i));
}

export function validateAppointmentInput(
  input: AppointmentInput,
  existingAppointments: ScheduledAppointment[],
  availability: AvailabilitySlot[],
  excludeAppointmentId?: string
): AppointmentFieldErrors {
  const errors: AppointmentFieldErrors = {};

  if (!input.memberId) errors.memberId = 'Select an assigned member.';
  if (!DATE_RE.test(input.date)) errors.date = 'Choose a valid session date.';
  if (!['TRAINING_SESSION', 'ASSESSMENT', 'CONSULTATION'].includes(input.type)) {
    errors.type = 'Choose a valid session type.';
  }
  if (!input.branchName.trim()) errors.branchName = 'Select a gym branch.';

  const startMins = toMinutes(input.startTime);
  const endMins = toMinutes(input.endTime);
  if (Number.isNaN(startMins)) errors.startTime = 'Enter a valid start time (HH:MM).';
  if (Number.isNaN(endMins)) errors.endTime = 'Enter a valid end time (HH:MM).';

  if (!Number.isNaN(startMins) && !Number.isNaN(endMins)) {
    if (endMins <= startMins) {
      errors.endTime = 'End time must be after start time.';
    } else if (endMins - startMins < 15 || endMins - startMins > 240) {
      errors.endTime = 'Session duration must be between 15 and 240 minutes.';
    }
  }

  if (Object.keys(errors).length > 0) return errors;

  // 1. Check conflicting active appointments on the same date
  const conflictingApt = existingAppointments.find(
    (apt) =>
      apt.id !== excludeAppointmentId &&
      apt.date === input.date &&
      ACTIVE_APPOINTMENT_STATUSES.includes(apt.status) &&
      timesOverlap(input.startTime, input.endTime, apt.startTime, apt.endTime)
  );
  if (conflictingApt) {
    errors.conflict = `Conflicts with ${conflictingApt.memberName} (${conflictingApt.startTime}–${conflictingApt.endTime}).`;
    return errors;
  }

  // 2. Check trainer availability / blocked unavailable slots for that day of week
  const dow = dayOfWeekFromIsoDate(input.date);
  if (dow !== null) {
    const daySlots = availability.filter((slot) => slot.dayOfWeek === dow);
    const blocked = daySlots.find(
      (slot) => !slot.isAvailable && timesOverlap(input.startTime, input.endTime, slot.startTime, slot.endTime)
    );
    if (blocked) {
      errors.conflict = `Overlaps unavailable block (${blocked.startTime}–${blocked.endTime}${blocked.label ? `: ${blocked.label}` : ''}).`;
      return errors;
    }

    const availableWindows = daySlots.filter((slot) => slot.isAvailable);
    if (availableWindows.length === 0) {
      errors.conflict = `No available coaching hours configured for ${DAY_NAMES[dow]}.`;
      return errors;
    }
    const coveredByWindow = availableWindows.some((slot) =>
      timeContains(slot.startTime, slot.endTime, input.startTime, input.endTime)
    );
    if (!coveredByWindow) {
      errors.conflict = `Selected time falls outside your available hours on ${DAY_NAMES[dow]}.`;
    }
  }

  return errors;
}

export function validateAvailabilityInput(
  input: AvailabilityInput,
  existingSlots: AvailabilitySlot[],
  excludeSlotId?: string
): AvailabilityFieldErrors {
  const errors: AvailabilityFieldErrors = {};

  if (!Number.isInteger(input.dayOfWeek) || input.dayOfWeek < 0 || input.dayOfWeek > 6) {
    errors.dayOfWeek = 'Select a valid day of the week.';
  }
  if (!input.branchName.trim()) {
    errors.branchName = 'Select a branch.';
  }

  const startMins = toMinutes(input.startTime);
  const endMins = toMinutes(input.endTime);
  if (Number.isNaN(startMins)) errors.startTime = 'Enter a valid start time (HH:MM).';
  if (Number.isNaN(endMins)) errors.endTime = 'Enter a valid end time (HH:MM).';
  if (!Number.isNaN(startMins) && !Number.isNaN(endMins) && endMins <= startMins) {
    errors.endTime = 'End time must be after start time.';
  }

  if (Object.keys(errors).length > 0) return errors;

  const overlapping = existingSlots.find(
    (slot) =>
      slot.id !== excludeSlotId &&
      slot.dayOfWeek === input.dayOfWeek &&
      slot.isAvailable === input.isAvailable &&
      timesOverlap(input.startTime, input.endTime, slot.startTime, slot.endTime)
  );
  if (overlapping) {
    errors.overlap = `Overlaps existing ${overlapping.isAvailable ? 'available' : 'unavailable'} slot (${overlapping.startTime}–${overlapping.endTime}).`;
  }

  return errors;
}
