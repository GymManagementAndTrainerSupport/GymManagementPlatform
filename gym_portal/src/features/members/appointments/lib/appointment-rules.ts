import {
  ACTIVE_APPOINTMENT_STATUSES,
  APPOINTMENT_DURATION_OPTIONS,
  APPOINTMENT_TYPE_LABELS,
  DEFAULT_DURATION_BY_TYPE,
  type FreeSlotOption,
  formatMinutesToTime,
  generateFreeAppointmentSlots,
  isBeforeAppointmentStart,
  timeIntervalContains,
  timeIntervalsOverlap,
  toTimeMinutes,
} from '@/shared/utils/appointment-meta';
import { DAY_NAMES, dayOfWeekFromIsoDate } from '@/shared/utils/calendar-week';
import type {
  AssignedTrainerOption,
  MemberAppointmentRecord,
} from '../types/member-appointments.types';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function splitUpcomingAndPastAppointments(
  appointments: MemberAppointmentRecord[],
  referenceDate: Date = new Date()
): {
  upcoming: MemberAppointmentRecord[];
  past: MemberAppointmentRecord[];
} {
  const upcoming: MemberAppointmentRecord[] = [];
  const past: MemberAppointmentRecord[] = [];

  for (const apt of appointments) {
    const isActiveStatus = ACTIVE_APPOINTMENT_STATUSES.includes(apt.status);
    if (isActiveStatus && isBeforeAppointmentStart(apt.date, apt.startTime, referenceDate)) {
      upcoming.push(apt);
    } else {
      past.push(apt);
    }
  }

  // Earliest upcoming first so upcoming[0] is always Next Upcoming; newest past first.
  upcoming.sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  past.sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`));

  return { upcoming, past };
}

export function canMemberManageAppointment(
  appointment: MemberAppointmentRecord,
  referenceDate: Date = new Date()
): {
  canReschedule: boolean;
  canCancel: boolean;
  restrictionReason: string | null;
} {
  if (!ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status)) {
    return {
      canReschedule: false,
      canCancel: false,
      restrictionReason:
        'Only pending or confirmed upcoming appointments can be rescheduled or cancelled.',
    };
  }

  if (!isBeforeAppointmentStart(appointment.date, appointment.startTime, referenceDate)) {
    return {
      canReschedule: false,
      canCancel: false,
      restrictionReason: 'This session has already started or passed and can no longer be changed.',
    };
  }

  return { canReschedule: true, canCancel: true, restrictionReason: null };
}

export {
  APPOINTMENT_DURATION_OPTIONS,
  DEFAULT_DURATION_BY_TYPE,
  formatMinutesToTime,
  type FreeSlotOption,
};

/**
 * Generates free bookable demo slots of `durationMinutes` (default 60) for
 * `(trainer, date, branchName)`, excluding busy trainer intervals, past times today,
 * and the member's own overlapping active appointments.
 */
export function getAvailableSlotsForDate(
  trainer: AssignedTrainerOption,
  dateIso: string,
  branchName: string,
  memberAppointments: MemberAppointmentRecord[],
  excludeAppointmentId?: string,
  referenceDate: Date = new Date(),
  durationMinutes = 60
): FreeSlotOption[] {
  return generateFreeAppointmentSlots({
    availabilityWindows: trainer.availabilityWindows,
    trainerBusySlots: trainer.busySlots,
    memberBusySlots: memberAppointments.filter((apt) => apt.id !== excludeAppointmentId),
    dateIso,
    branchName,
    durationMinutes,
    referenceDate,
  });
}

/**
 * Validates member booking/rescheduling rules against SRS FR-APT-02, FR-APT-04 & FR-APT-05.
 */
export function validateMemberAppointmentSlot(args: {
  hasActiveMembership: boolean;
  trainer: AssignedTrainerOption | undefined;
  date: string;
  startTime: string;
  endTime: string;
  type: string;
  branchName: string;
  memberAppointments: MemberAppointmentRecord[];
  excludeAppointmentId?: string;
  referenceDate?: Date;
}): { ok: true } | { ok: false; message: string } {
  const ref = args.referenceDate ?? new Date();

  if (!args.hasActiveMembership) {
    return {
      ok: false,
      message: 'An active gym membership is required to book or reschedule appointments.',
    };
  }

  if (!args.trainer) {
    return { ok: false, message: 'Select one of your assigned trainers.' };
  }

  if (!DATE_RE.test(args.date)) {
    return { ok: false, message: 'Choose a valid appointment date.' };
  }

  if (!['TRAINING_SESSION', 'ASSESSMENT', 'CONSULTATION'].includes(args.type)) {
    return { ok: false, message: 'Choose a valid appointment type.' };
  }

  if (!args.trainer.branchNames.includes(args.branchName)) {
    return {
      ok: false,
      message: `${args.trainer.fullName} does not coach at ${args.branchName}.`,
    };
  }

  const startMins = toTimeMinutes(args.startTime);
  const endMins = toTimeMinutes(args.endTime);
  if (Number.isNaN(startMins) || Number.isNaN(endMins) || endMins <= startMins) {
    return { ok: false, message: 'Select a valid start and end time.' };
  }
  if (endMins - startMins < 15 || endMins - startMins > 240) {
    return { ok: false, message: 'Session duration must be between 15 and 240 minutes.' };
  }

  if (!isBeforeAppointmentStart(args.date, args.startTime, ref)) {
    return {
      ok: false,
      message: 'Appointments must be scheduled for a future time slot.',
    };
  }

  const dow = dayOfWeekFromIsoDate(args.date);
  if (dow === null) {
    return { ok: false, message: 'Choose a valid date.' };
  }

  const branchWindows = args.trainer.availabilityWindows.filter(
    (w) => w.dayOfWeek === dow && w.branchName === args.branchName
  );
  if (branchWindows.length === 0) {
    return {
      ok: false,
      message: `${args.trainer.fullName} has no available coaching hours on ${DAY_NAMES[dow]} at ${args.branchName}.`,
    };
  }

  const insideWindow = branchWindows.some((w) =>
    timeIntervalContains(w.startTime, w.endTime, args.startTime, args.endTime)
  );
  if (!insideWindow) {
    return {
      ok: false,
      message: `Selected time falls outside ${args.trainer.fullName}'s available hours on ${DAY_NAMES[dow]}.`,
    };
  }

  const busyOverlap = args.trainer.busySlots.find(
    (b) =>
      b.date === args.date &&
      timeIntervalsOverlap(args.startTime, args.endTime, b.startTime, b.endTime)
  );
  if (busyOverlap) {
    return {
      ok: false,
      message: `Slot overlaps ${args.trainer.fullName}'s existing schedule (${busyOverlap.startTime}–${busyOverlap.endTime}).`,
    };
  }

  const selfOverlap = args.memberAppointments.find(
    (apt) =>
      apt.id !== args.excludeAppointmentId &&
      apt.date === args.date &&
      ACTIVE_APPOINTMENT_STATUSES.includes(apt.status) &&
      timeIntervalsOverlap(args.startTime, args.endTime, apt.startTime, apt.endTime)
  );
  if (selfOverlap) {
    return {
      ok: false,
      message: `Conflicts with your existing ${APPOINTMENT_TYPE_LABELS[selfOverlap.type]} (${selfOverlap.startTime}–${selfOverlap.endTime}).`,
    };
  }

  return { ok: true };
}
