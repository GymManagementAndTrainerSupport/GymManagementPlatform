import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { AppointmentStatus } from '../../dashboard/types/trainer-dashboard.types';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import {
  canTransitionAppointmentStatus,
  isAppointmentEditable,
  validateAppointmentInput,
  validateAvailabilityInput,
} from '../lib/schedule-rules';
import { mockScheduleStore } from '../mocks/trainer-schedule.mock';
import type {
  AppointmentFieldErrors,
  AppointmentInput,
  AvailabilityFieldErrors,
  AvailabilityInput,
  AvailabilitySlot,
  ScheduleData,
  ScheduledAppointment,
  ScheduleTrainerContext,
} from '../types/trainer-schedule.types';

// Trainer Schedule & Appointments data-access layer.
//
// TODO(api): gym_services and src/shared/lib/api-client.ts have no scheduling, appointment, or
// trainer-availability endpoints yet (no OpenAPI contract). Expected endpoints scoped to the
// signed-in trainer and active gym:
//   GET    /trainer/schedule                         -> { appointments, availability }
//   POST   /trainer/appointments                     -> AppointmentInput -> ScheduledAppointment
//   PATCH  /trainer/appointments/{id}                -> AppointmentInput -> ScheduledAppointment
//   PATCH  /trainer/appointments/{id}/status         -> { status: AppointmentStatus }
//   POST   /trainer/availability                     -> AvailabilityInput -> AvailabilitySlot
//   PATCH  /trainer/availability/{id}                -> AvailabilityInput -> AvailabilitySlot
//   DELETE /trainer/availability/{id}
// Real API calls and development mock data stay separate so failures never fall back silently.

export class ScheduleUnavailableError extends Error {
  constructor(message = 'Schedule & Appointments is not connected to a live backend API yet.') {
    super(message);
    this.name = 'ScheduleUnavailableError';
  }
}

export type AppointmentSaveResult =
  | { ok: true; appointment: ScheduledAppointment }
  | { ok: false; reason: 'invalid'; errors: AppointmentFieldErrors }
  | { ok: false; reason: 'not_found' | 'not_editable' | 'not_allowed' };

export type AvailabilitySaveResult =
  | { ok: true; slot: AvailabilitySlot }
  | { ok: false; reason: 'invalid'; errors: AvailabilityFieldErrors }
  | { ok: false; reason: 'not_found' };

function requireMocks() {
  if (!isMockDataEnabled()) throw new ScheduleUnavailableError();
}

const ownApt = (ctx: ScheduleTrainerContext) => (apt: ScheduledAppointment) =>
  apt.trainerId === ctx.trainerId && apt.gymId === (ctx.gymId ?? 'mock-gym-a');

const ownSlot = (ctx: ScheduleTrainerContext) => (slot: AvailabilitySlot) =>
  slot.trainerId === ctx.trainerId && slot.gymId === (ctx.gymId ?? 'mock-gym-a');

const defaultTodayIso = (referenceDate: Date = new Date()) =>
  referenceDate.toISOString().slice(0, 10);

export async function getTrainerScheduleData(
  ctx: ScheduleTrainerContext,
  referenceDate: Date = new Date()
): Promise<ScheduleData> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const todayDate = defaultTodayIso(referenceDate);
  const { members, branches } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const assignedIds = new Set(members.map((m) => m.id));
  const store = mockScheduleStore(ctx.trainerId, gymId, todayDate);

  const appointments = store.appointments
    .filter((apt) => ownApt(ctx)(apt) && assignedIds.has(apt.memberId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const availability = store.availability
    .filter(ownSlot(ctx))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));

  return {
    appointments: structuredClone(appointments),
    availability: structuredClone(availability),
    members: members.map((m) => ({
      id: m.id,
      fullName: m.fullName,
      initials: m.initials,
      branchName: m.branchName,
    })),
    branches,
    todayDate,
    source: 'mock',
  };
}

export async function createScheduledAppointment(
  ctx: ScheduleTrainerContext,
  input: AppointmentInput,
  referenceDate: Date = new Date()
): Promise<AppointmentSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const todayDate = defaultTodayIso(referenceDate);
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const store = mockScheduleStore(ctx.trainerId, gymId, todayDate);

  const ownApts = store.appointments.filter(ownApt(ctx));
  const ownSlots = store.availability.filter(ownSlot(ctx));
  const errors = validateAppointmentInput(input, ownApts, ownSlots);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) {
    errors.memberId = 'This member is not assigned to you.';
  }
  if (Object.keys(errors).length > 0 || !member) {
    return { ok: false, reason: 'invalid', errors };
  }

  const appointment: ScheduledAppointment = {
    id: `apt-${++store.seq}`,
    trainerId: ctx.trainerId,
    gymId,
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    type: input.type,
    branchName: input.branchName.trim(),
    status: 'CONFIRMED',
    note: input.note.trim() ? input.note.trim() : undefined,
  };

  store.appointments.push(appointment);
  return { ok: true, appointment: structuredClone(appointment) };
}

export async function updateScheduledAppointment(
  ctx: ScheduleTrainerContext,
  appointmentId: string,
  input: AppointmentInput,
  referenceDate: Date = new Date()
): Promise<AppointmentSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const todayDate = defaultTodayIso(referenceDate);
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const store = mockScheduleStore(ctx.trainerId, gymId, todayDate);

  const existing = store.appointments.find((a) => a.id === appointmentId && ownApt(ctx)(a));
  if (!existing || !members.some((m) => m.id === existing.memberId)) {
    return { ok: false, reason: 'not_found' };
  }
  if (!isAppointmentEditable(existing)) {
    return { ok: false, reason: 'not_editable' };
  }

  const ownApts = store.appointments.filter(ownApt(ctx));
  const ownSlots = store.availability.filter(ownSlot(ctx));
  const errors = validateAppointmentInput(input, ownApts, ownSlots, existing.id);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) {
    errors.memberId = 'This member is not assigned to you.';
  }
  if (Object.keys(errors).length > 0 || !member) {
    return { ok: false, reason: 'invalid', errors };
  }

  Object.assign(existing, {
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    type: input.type,
    branchName: input.branchName.trim(),
    note: input.note.trim() ? input.note.trim() : undefined,
  });

  return { ok: true, appointment: structuredClone(existing) };
}

export async function changeAppointmentStatus(
  ctx: ScheduleTrainerContext,
  appointmentId: string,
  nextStatus: AppointmentStatus,
  referenceDate: Date = new Date()
): Promise<AppointmentSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const todayDate = defaultTodayIso(referenceDate);
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const store = mockScheduleStore(ctx.trainerId, gymId, todayDate);

  const existing = store.appointments.find((a) => a.id === appointmentId && ownApt(ctx)(a));
  if (!existing || !members.some((m) => m.id === existing.memberId)) {
    return { ok: false, reason: 'not_found' };
  }
  if (!canTransitionAppointmentStatus(existing.status, nextStatus)) {
    return { ok: false, reason: 'not_allowed' };
  }

  existing.status = nextStatus;
  return { ok: true, appointment: structuredClone(existing) };
}

export async function upsertAvailabilitySlot(
  ctx: ScheduleTrainerContext,
  slotId: string | null,
  input: AvailabilityInput,
  referenceDate: Date = new Date()
): Promise<AvailabilitySaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const todayDate = defaultTodayIso(referenceDate);
  const store = mockScheduleStore(ctx.trainerId, gymId, todayDate);
  const ownSlots = store.availability.filter(ownSlot(ctx));

  if (slotId) {
    const target = ownSlots.find((s) => s.id === slotId);
    if (!target) return { ok: false, reason: 'not_found' };
    const errors = validateAvailabilityInput(input, ownSlots, slotId);
    if (Object.keys(errors).length > 0) return { ok: false, reason: 'invalid', errors };
    Object.assign(target, {
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      branchName: input.branchName.trim(),
      isAvailable: input.isAvailable,
      label: input.label.trim() ? input.label.trim() : undefined,
    });
    return { ok: true, slot: structuredClone(target) };
  }

  const errors = validateAvailabilityInput(input, ownSlots);
  if (Object.keys(errors).length > 0) return { ok: false, reason: 'invalid', errors };

  const created: AvailabilitySlot = {
    id: `av-${++store.seq}`,
    trainerId: ctx.trainerId,
    gymId,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    branchName: input.branchName.trim(),
    isAvailable: input.isAvailable,
    label: input.label.trim() ? input.label.trim() : undefined,
  };
  store.availability.push(created);
  return { ok: true, slot: structuredClone(created) };
}

export async function deleteAvailabilitySlot(
  ctx: ScheduleTrainerContext,
  slotId: string,
  referenceDate: Date = new Date()
): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const todayDate = defaultTodayIso(referenceDate);
  const store = mockScheduleStore(ctx.trainerId, gymId, todayDate);
  const idx = store.availability.findIndex((s) => s.id === slotId && ownSlot(ctx)(s));
  if (idx === -1) return { ok: false, reason: 'not_found' };
  store.availability.splice(idx, 1);
  return { ok: true };
}
