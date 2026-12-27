'use server';

import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import type {
  AppointmentStatus,
  AppointmentType,
} from '../dashboard/types/trainer-dashboard.types';
import {
  changeAppointmentStatus,
  createScheduledAppointment,
  deleteAvailabilitySlot,
  ScheduleUnavailableError,
  updateScheduledAppointment,
  upsertAvailabilitySlot,
} from './services/trainer-schedule.service';
import type {
  AppointmentFieldErrors,
  AppointmentInput,
  AvailabilityFieldErrors,
  AvailabilityInput,
  DayOfWeek,
  ScheduledAppointment,
  AvailabilitySlot,
} from './types/trainer-schedule.types';

export type AppointmentActionResult =
  | { ok: true; appointment: ScheduledAppointment }
  | { ok: false; errors?: AppointmentFieldErrors; message: string };

export type AvailabilityActionResult =
  | { ok: true; slot: AvailabilitySlot }
  | { ok: false; errors?: AvailabilityFieldErrors; message: string };

const str = (value: unknown, max = 300) => (typeof value === 'string' ? value.slice(0, max) : '');

async function context(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

const APT_TYPES: AppointmentType[] = ['TRAINING_SESSION', 'ASSESSMENT', 'CONSULTATION'];
const APT_STATUSES: AppointmentStatus[] = [
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'COMPLETED',
  'DECLINED',
  'CANCELLED',
  'NO_SHOW',
];

function readAppointmentInput(raw: unknown): AppointmentInput {
  const value = (raw ?? {}) as Record<string, unknown>;
  const type = APT_TYPES.includes(value.type as AppointmentType)
    ? (value.type as AppointmentType)
    : 'TRAINING_SESSION';
  return {
    memberId: str(value.memberId, 64),
    date: str(value.date, 20),
    startTime: str(value.startTime, 10),
    endTime: str(value.endTime, 10),
    type,
    branchName: str(value.branchName, 120),
    note: str(value.note, 300),
  };
}

function readAvailabilityInput(raw: unknown): AvailabilityInput {
  const value = (raw ?? {}) as Record<string, unknown>;
  const dow =
    typeof value.dayOfWeek === 'number' && Number.isInteger(value.dayOfWeek)
      ? (value.dayOfWeek as DayOfWeek)
      : (1 as DayOfWeek);
  return {
    dayOfWeek: dow,
    startTime: str(value.startTime, 10),
    endTime: str(value.endTime, 10),
    branchName: str(value.branchName, 120),
    isAvailable: value.isAvailable !== false,
    label: str(value.label, 120),
  };
}

const APT_MESSAGES = {
  invalid: 'Please check the highlighted session details.',
  not_found: 'This appointment is no longer available.',
  not_editable: 'Completed, declined, cancelled, or no-show appointments cannot be edited.',
  not_allowed: 'That status transition is not permitted for this appointment.',
} as const;

export async function saveAppointmentAction(args: {
  locale: string;
  appointmentId?: string | null;
  input: unknown;
}): Promise<AppointmentActionResult> {
  try {
    const ctx = await context(args.locale);
    const input = readAppointmentInput(args.input);
    const id =
      typeof args.appointmentId === 'string' && args.appointmentId ? args.appointmentId : null;
    const result = id
      ? await updateScheduledAppointment(ctx, id, input)
      : await createScheduledAppointment(ctx, input);
    if (!result.ok) {
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message: APT_MESSAGES[result.reason],
      };
    }
    return { ok: true, appointment: result.appointment };
  } catch (error) {
    if (error instanceof ScheduleUnavailableError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function changeAppointmentStatusAction(args: {
  locale: string;
  appointmentId: string;
  status: AppointmentStatus;
}): Promise<AppointmentActionResult> {
  try {
    const ctx = await context(args.locale);
    if (!APT_STATUSES.includes(args.status)) {
      return { ok: false, message: APT_MESSAGES.not_allowed };
    }
    const result = await changeAppointmentStatus(ctx, str(args.appointmentId, 64), args.status);
    if (!result.ok) return { ok: false, message: APT_MESSAGES[result.reason] };
    return { ok: true, appointment: result.appointment };
  } catch (error) {
    if (error instanceof ScheduleUnavailableError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function saveAvailabilitySlotAction(args: {
  locale: string;
  slotId?: string | null;
  input: unknown;
}): Promise<AvailabilityActionResult> {
  try {
    const ctx = await context(args.locale);
    const slotId = typeof args.slotId === 'string' && args.slotId ? slotIdSafe(args.slotId) : null;
    const result = await upsertAvailabilitySlot(ctx, slotId, readAvailabilityInput(args.input));
    if (!result.ok) {
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message:
          result.reason === 'not_found'
            ? 'This availability slot is no longer present.'
            : 'Check the availability window details.',
      };
    }
    return { ok: true, slot: result.slot };
  } catch (error) {
    if (error instanceof ScheduleUnavailableError) return { ok: false, message: error.message };
    throw error;
  }
}

const slotIdSafe = (raw: string) => raw.slice(0, 64);

export async function deleteAvailabilitySlotAction(args: {
  locale: string;
  slotId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const ctx = await context(args.locale);
    const result = await deleteAvailabilitySlot(ctx, str(args.slotId, 64));
    if (!result.ok) return { ok: false, message: 'Availability slot not found.' };
    return { ok: true };
  } catch (error) {
    if (error instanceof ScheduleUnavailableError) return { ok: false, message: error.message };
    throw error;
  }
}
