import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import {
  ACTIVE_APPOINTMENT_STATUSES,
  APPOINTMENT_TYPE_LABELS,
  type AppointmentInterval,
  type FreeSlotOption,
  generateFreeAppointmentSlots,
  isBeforeAppointmentStart,
  timeIntervalContains,
  timeIntervalsOverlap,
  toTimeMinutes,
} from '@/shared/utils/appointment-meta';
import { DAY_NAMES, dayOfWeekFromIsoDate } from '@/shared/utils/calendar-week';
import type {
  DeskAppointmentRecord,
  DeskAppointmentTrainer,
  DeskAppointmentsFilter,
  DeskAppointmentsQuery,
  DeskBranchScheduleHours,
} from '../types/desk-appointments.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const DESK_APPOINTMENTS_PAGE_SIZE = 10;

export const DEFAULT_DESK_APPOINTMENTS_QUERY: DeskAppointmentsQuery = {
  search: '',
  filter: 'all',
  page: 1,
};

export const DESK_APPOINTMENT_FILTER_TABS: ReadonlyArray<{
  value: DeskAppointmentsFilter;
  label: string;
}> = [
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
];

export function isMemberMembershipEligibleForAppointment(
  member: Pick<DeskMemberRecord, 'membershipStatus' | 'accountStatus'> | undefined | null
): boolean {
  if (!member) return false;
  if (member.accountStatus === 'DEACTIVATED') return false;
  return member.membershipStatus === 'ACTIVE' || member.membershipStatus === 'EXPIRING_SOON';
}

export function getMemberAppointmentEligibilityMessage(
  member:
    Pick<DeskMemberRecord, 'fullName' | 'membershipStatus' | 'accountStatus'> | undefined | null
): string | null {
  if (!member) return 'Select a member from this gym.';
  if (member.accountStatus === 'DEACTIVATED') {
    return `${member.fullName}'s account is deactivated and cannot book appointments.`;
  }
  if (!isMemberMembershipEligibleForAppointment(member)) {
    return `${member.fullName} does not have an active membership (current status: ${member.membershipStatus.replace('_', ' ').toLowerCase()}).`;
  }
  return null;
}

export function getDeskTrainerBusyIntervals(args: {
  trainerId: string;
  appointments: DeskAppointmentRecord[];
  baselineBusySlots?: Record<string, AppointmentInterval[]>;
  excludeAppointmentId?: string;
}): AppointmentInterval[] {
  const fromAppointments: AppointmentInterval[] = args.appointments
    .filter(
      (apt) =>
        apt.id !== args.excludeAppointmentId &&
        apt.trainerId === args.trainerId &&
        ACTIVE_APPOINTMENT_STATUSES.includes(apt.status)
    )
    .map((apt) => ({
      date: apt.date,
      startTime: apt.startTime,
      endTime: apt.endTime,
      status: apt.status,
    }));

  const baseline = args.baselineBusySlots?.[args.trainerId] ?? [];
  return [...fromAppointments, ...baseline];
}

export function getDeskMemberBusyIntervals(args: {
  memberId: string;
  appointments: DeskAppointmentRecord[];
  excludeAppointmentId?: string;
}): AppointmentInterval[] {
  return args.appointments
    .filter(
      (apt) =>
        apt.id !== args.excludeAppointmentId &&
        apt.memberId === args.memberId &&
        ACTIVE_APPOINTMENT_STATUSES.includes(apt.status)
    )
    .map((apt) => ({
      date: apt.date,
      startTime: apt.startTime,
      endTime: apt.endTime,
      status: apt.status,
    }));
}

export function getAvailableDeskSlotsForTrainer(args: {
  trainer: DeskAppointmentTrainer;
  branch: DeskBranchScheduleHours | undefined;
  dateIso: string;
  appointments: DeskAppointmentRecord[];
  memberId?: string | null;
  baselineBusySlots?: Record<string, AppointmentInterval[]>;
  excludeAppointmentId?: string;
  durationMinutes?: number;
  referenceDate?: Date;
}): FreeSlotOption[] {
  if (!args.branch || !args.branch.isActive) return [];

  const trainerBusySlots = getDeskTrainerBusyIntervals({
    trainerId: args.trainer.id,
    appointments: args.appointments,
    baselineBusySlots: args.baselineBusySlots,
    excludeAppointmentId: args.excludeAppointmentId,
  });

  const memberBusySlots = args.memberId
    ? getDeskMemberBusyIntervals({
        memberId: args.memberId,
        appointments: args.appointments,
        excludeAppointmentId: args.excludeAppointmentId,
      })
    : [];

  return generateFreeAppointmentSlots({
    availabilityWindows: args.trainer.availabilityWindows,
    trainerBusySlots,
    memberBusySlots,
    dateIso: args.dateIso,
    branchName: args.branch.branchName,
    durationMinutes: args.durationMinutes ?? 60,
    referenceDate: args.referenceDate,
    branchOpenTime: args.branch.openTime,
    branchCloseTime: args.branch.closeTime,
  });
}

export function getAvailableDeskTrainersForDate(args: {
  trainers: DeskAppointmentTrainer[];
  branch: DeskBranchScheduleHours | undefined;
  dateIso: string;
  appointments: DeskAppointmentRecord[];
  memberId?: string | null;
  baselineBusySlots?: Record<string, AppointmentInterval[]>;
  excludeAppointmentId?: string;
  durationMinutes?: number;
  referenceDate?: Date;
}): Array<{ trainer: DeskAppointmentTrainer; slots: FreeSlotOption[] }> {
  if (!args.branch || !args.branch.isActive) return [];

  return args.trainers
    .map((trainer) => ({
      trainer,
      slots: getAvailableDeskSlotsForTrainer({
        trainer,
        branch: args.branch,
        dateIso: args.dateIso,
        appointments: args.appointments,
        memberId: args.memberId,
        baselineBusySlots: args.baselineBusySlots,
        excludeAppointmentId: args.excludeAppointmentId,
        durationMinutes: args.durationMinutes,
        referenceDate: args.referenceDate,
      }),
    }))
    .filter((entry) => entry.slots.length > 0);
}

/**
 * Centralized validation for SRS FR-APT-03 & FR-APT-04:
 * - Active membership check
 * - Active branch & branch opening hours
 * - Trainer branch assignment & coaching availability window
 * - Future slot check
 * - Trainer overlap & member overlap exclusion
 */
export function validateDeskAppointmentSlot(args: {
  member: DeskMemberRecord | undefined;
  trainer: DeskAppointmentTrainer | undefined;
  branch: DeskBranchScheduleHours | undefined;
  date: string;
  startTime: string;
  endTime: string;
  type: string;
  purpose: string;
  appointments: DeskAppointmentRecord[];
  baselineBusySlots?: Record<string, AppointmentInterval[]>;
  excludeAppointmentId?: string;
  referenceDate?: Date;
}): { ok: true } | { ok: false; message: string } {
  const ref = args.referenceDate ?? new Date();

  const memberIssue = getMemberAppointmentEligibilityMessage(args.member);
  if (memberIssue) {
    return { ok: false, message: memberIssue };
  }

  if (!args.branch || !args.branch.isActive) {
    return { ok: false, message: 'Select an active gym branch.' };
  }

  if (!args.trainer) {
    return { ok: false, message: 'Select an available trainer.' };
  }

  if (!ISO_DATE_RE.test(args.date)) {
    return { ok: false, message: 'Choose a valid appointment date.' };
  }

  if (!['TRAINING_SESSION', 'ASSESSMENT', 'CONSULTATION'].includes(args.type)) {
    return { ok: false, message: 'Choose a valid appointment purpose type.' };
  }

  if (args.purpose.trim().length < 2 || args.purpose.trim().length > 140) {
    return {
      ok: false,
      message: 'Enter an appointment purpose (2–140 characters).',
    };
  }

  if (!args.trainer.branchNames.includes(args.branch.branchName)) {
    return {
      ok: false,
      message: `${args.trainer.fullName} does not coach at ${args.branch.branchName}.`,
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
    return { ok: false, message: 'Appointments must be scheduled for a future time slot.' };
  }

  if (
    !timeIntervalContains(args.branch.openTime, args.branch.closeTime, args.startTime, args.endTime)
  ) {
    return {
      ok: false,
      message: `Selected time falls outside ${args.branch.branchName} hours (${args.branch.openTime}–${args.branch.closeTime}).`,
    };
  }

  const dow = dayOfWeekFromIsoDate(args.date);
  if (dow === null) {
    return { ok: false, message: 'Choose a valid date.' };
  }

  const branchWindows = args.trainer.availabilityWindows.filter(
    (w) => w.dayOfWeek === dow && w.branchName === args.branch!.branchName
  );
  if (branchWindows.length === 0) {
    return {
      ok: false,
      message: `${args.trainer.fullName} is not available on ${DAY_NAMES[dow]} at ${args.branch.branchName}.`,
    };
  }

  const insideWindow = branchWindows.some((w) =>
    timeIntervalContains(w.startTime, w.endTime, args.startTime, args.endTime)
  );
  if (!insideWindow) {
    return {
      ok: false,
      message: `Selected time falls outside ${args.trainer.fullName}'s available coaching window.`,
    };
  }

  const trainerBusy = getDeskTrainerBusyIntervals({
    trainerId: args.trainer.id,
    appointments: args.appointments,
    baselineBusySlots: args.baselineBusySlots,
    excludeAppointmentId: args.excludeAppointmentId,
  });
  const trainerOverlap = trainerBusy.find(
    (slot) =>
      slot.date === args.date &&
      (!slot.status || ACTIVE_APPOINTMENT_STATUSES.includes(slot.status)) &&
      timeIntervalsOverlap(args.startTime, args.endTime, slot.startTime, slot.endTime)
  );
  if (trainerOverlap) {
    return {
      ok: false,
      message: `${args.trainer.fullName} already has a booking from ${trainerOverlap.startTime} to ${trainerOverlap.endTime}.`,
    };
  }

  const memberBusy = getDeskMemberBusyIntervals({
    memberId: args.member!.id,
    appointments: args.appointments,
    excludeAppointmentId: args.excludeAppointmentId,
  });
  const memberOverlap = memberBusy.find(
    (slot) =>
      slot.date === args.date &&
      (!slot.status || ACTIVE_APPOINTMENT_STATUSES.includes(slot.status)) &&
      timeIntervalsOverlap(args.startTime, args.endTime, slot.startTime, slot.endTime)
  );
  if (memberOverlap) {
    return {
      ok: false,
      message: `${args.member!.fullName} already has an appointment from ${memberOverlap.startTime} to ${memberOverlap.endTime}.`,
    };
  }

  return { ok: true };
}

export function matchesDeskAppointmentFilter(
  appointment: DeskAppointmentRecord,
  filter: DeskAppointmentsFilter,
  todayDate: string,
  referenceDate: Date = new Date()
): boolean {
  switch (filter) {
    case 'today':
      return appointment.date === todayDate;
    case 'upcoming':
      return (
        ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status) &&
        isBeforeAppointmentStart(appointment.date, appointment.startTime, referenceDate)
      );
    case 'completed':
      return appointment.status === 'COMPLETED';
    case 'cancelled':
      return appointment.status === 'CANCELLED' || appointment.status === 'DECLINED';
    case 'all':
      return true;
  }
}

export function matchesDeskAppointmentSearch(
  appointment: DeskAppointmentRecord,
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const typeLabel = APPOINTMENT_TYPE_LABELS[appointment.type].toLowerCase();
  return (
    appointment.memberName.toLowerCase().includes(q) ||
    appointment.memberCode.toLowerCase().includes(q) ||
    appointment.memberPhone.toLowerCase().includes(q) ||
    appointment.trainerName.toLowerCase().includes(q) ||
    appointment.purpose.toLowerCase().includes(q) ||
    appointment.branchName.toLowerCase().includes(q) ||
    typeLabel.includes(q)
  );
}

export function sortDeskAppointments(
  appointments: DeskAppointmentRecord[],
  filter: DeskAppointmentsFilter
): DeskAppointmentRecord[] {
  return [...appointments].sort((a, b) => {
    const keyA = `${a.date}T${a.startTime}`;
    const keyB = `${b.date}T${b.startTime}`;
    if (filter === 'upcoming' || filter === 'today') {
      return keyA.localeCompare(keyB);
    }
    return keyB.localeCompare(keyA);
  });
}

export function applyDeskAppointmentsQuery(
  appointments: DeskAppointmentRecord[],
  query: DeskAppointmentsQuery,
  todayDate: string,
  referenceDate: Date = new Date()
): DeskAppointmentRecord[] {
  const filtered = appointments.filter(
    (apt) =>
      matchesDeskAppointmentFilter(apt, query.filter, todayDate, referenceDate) &&
      matchesDeskAppointmentSearch(apt, query.search)
  );
  return sortDeskAppointments(filtered, query.filter);
}

export function countDeskAppointmentsByFilter(
  appointments: DeskAppointmentRecord[],
  todayDate: string,
  referenceDate: Date = new Date()
): Record<DeskAppointmentsFilter, number> {
  return {
    all: appointments.length,
    today: appointments.filter((a) =>
      matchesDeskAppointmentFilter(a, 'today', todayDate, referenceDate)
    ).length,
    upcoming: appointments.filter((a) =>
      matchesDeskAppointmentFilter(a, 'upcoming', todayDate, referenceDate)
    ).length,
    completed: appointments.filter((a) =>
      matchesDeskAppointmentFilter(a, 'completed', todayDate, referenceDate)
    ).length,
    cancelled: appointments.filter((a) =>
      matchesDeskAppointmentFilter(a, 'cancelled', todayDate, referenceDate)
    ).length,
  };
}
