import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { APPOINTMENT_TYPE_LABELS } from '@/shared/utils/appointment-meta';
import {
  canMemberManageAppointment,
  validateMemberAppointmentSlot,
} from '../lib/appointment-rules';
import {
  createMockAssignedTrainers,
  getMockAppointmentsForMember,
  upsertMockMemberAppointment,
} from '../mocks/member-appointments.mock';
import type {
  AssignedTrainerOption,
  BookAppointmentInput,
  CancelAppointmentInput,
  MemberAppointmentMutationResult,
  MemberAppointmentRecord,
  MemberAppointmentsPageData,
  RescheduleAppointmentInput,
} from '../types/member-appointments.types';

// Member Appointments data-access layer.
//
// TODO(api): gym_services does not yet expose Member Appointment endpoints or OpenAPI contracts.
// Replace mock retrieval and mutations below with authenticated calls once Module 8 is built:
//   - GET   /appointments/me                  (FR-APT-07: member's upcoming & past appointments)
//   - GET   /trainers/me/availability         (FR-APT-01/02: assigned trainer open slots)
//   - POST  /appointments                     (FR-APT-02/04: request booking with overlap/membership check)
//   - PATCH /appointments/:id/reschedule      (FR-APT-04/05: request rescheduled slot)
//   - POST  /appointments/:id/cancel          (FR-APT-05: cancel before start with required reason)

export class MemberAppointmentsUnavailableError extends Error {
  constructor(message = 'Your appointments could not be loaded right now.') {
    super(message);
    this.name = 'MemberAppointmentsUnavailableError';
  }
}

export function buildMemberAppointmentsData(
  input: {
    memberId: string;
    memberName: string;
    gymId: string;
    gymName: string;
    hasActiveMembership: boolean;
    assignedTrainers: AssignedTrainerOption[];
    appointments: MemberAppointmentRecord[];
    source: 'mock' | 'api';
  },
  referenceDate: Date = new Date()
): MemberAppointmentsPageData {
  // Strictly isolate records to the signed-in member & gym context.
  const scopedAppointments = input.appointments.filter(
    (apt) => apt.memberId === input.memberId && apt.gymId === input.gymId
  );

  return {
    generatedAt: referenceDate.toISOString(),
    todayDate: referenceDate.toISOString().slice(0, 10),
    memberId: input.memberId,
    memberName: input.memberName,
    gymId: input.gymId,
    gymName: input.gymName,
    hasActiveMembership: input.hasActiveMembership,
    assignedTrainers: input.assignedTrainers,
    appointments: scopedAppointments,
    source: input.source,
  };
}

export async function getMemberAppointmentsPageData(
  context?: {
    memberId?: string;
    memberName?: string;
    gymId?: string;
    gymName?: string;
    hasActiveMembership?: boolean;
  },
  referenceDate: Date = new Date()
): Promise<MemberAppointmentsPageData> {
  if (!isMockDataEnabled()) {
    throw new MemberAppointmentsUnavailableError(
      'Member Appointments service is not connected to a live backend API yet.'
    );
  }

  const memberId = context?.memberId ?? 'demo-user-member';
  const memberName = context?.memberName ?? 'Mekdes Member';
  const gymId = context?.gymId ?? 'mock-gym-a';
  const gymName = context?.gymName ?? 'Sample Gym A';

  const assignedTrainers = createMockAssignedTrainers({ referenceDate });
  const appointments = getMockAppointmentsForMember({ memberId, gymId, referenceDate });

  return buildMemberAppointmentsData(
    {
      memberId,
      memberName,
      gymId,
      gymName,
      hasActiveMembership: context?.hasActiveMembership ?? true,
      assignedTrainers,
      appointments,
      source: 'mock',
    },
    referenceDate
  );
}

export async function bookMemberAppointment(
  context: {
    memberId: string;
    gymId: string;
    hasActiveMembership?: boolean;
  },
  input: BookAppointmentInput,
  referenceDate: Date = new Date()
): Promise<MemberAppointmentMutationResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Appointment booking is not connected to a live backend API yet.',
    };
  }

  const trainers = createMockAssignedTrainers({ referenceDate });
  const trainer = trainers.find((t) => t.id === input.trainerId);
  const existing = getMockAppointmentsForMember({
    memberId: context.memberId,
    gymId: context.gymId,
    referenceDate,
  }).filter((apt) => apt.memberId === context.memberId && apt.gymId === context.gymId);

  const check = validateMemberAppointmentSlot({
    hasActiveMembership: context.hasActiveMembership ?? true,
    trainer,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    type: input.type,
    branchName: input.branchName,
    memberAppointments: existing,
    referenceDate,
  });

  if (!check.ok || !trainer) {
    return { ok: false, message: !check.ok ? check.message : 'Select an assigned trainer.' };
  }

  const note = input.memberNote?.trim() ? input.memberNote.trim().slice(0, 240) : null;

  const created: MemberAppointmentRecord = {
    id: `mapt-req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: context.memberId,
    gymId: context.gymId,
    trainerId: trainer.id,
    trainerName: trainer.fullName,
    trainerInitials: trainer.initials,
    trainerAvatarUrl: trainer.avatarUrl,
    title: `${APPOINTMENT_TYPE_LABELS[input.type]} with ${trainer.fullName}`,
    type: input.type,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    branchName: input.branchName,
    locationDetail:
      input.branchName === 'Kazanchis Branch'
        ? 'Studio Floor 2'
        : 'Strength & Coaching Zone B',
    status: 'PENDING_CONFIRMATION',
    trainerInstructions: null,
    memberNote: note,
    cancellationReason: null,
    createdAt: referenceDate.toISOString(),
  };

  upsertMockMemberAppointment(context.memberId, context.gymId, created);

  return {
    ok: true,
    appointment: created,
    message: 'Demo appointment request submitted (awaiting trainer confirmation).',
  };
}

export async function rescheduleMemberAppointment(
  context: {
    memberId: string;
    gymId: string;
    hasActiveMembership?: boolean;
  },
  input: RescheduleAppointmentInput,
  referenceDate: Date = new Date()
): Promise<MemberAppointmentMutationResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Appointment rescheduling is not connected to a live backend API yet.',
    };
  }

  const existingList = getMockAppointmentsForMember({
    memberId: context.memberId,
    gymId: context.gymId,
    referenceDate,
  }).filter((apt) => apt.memberId === context.memberId && apt.gymId === context.gymId);

  const target = existingList.find((apt) => apt.id === input.appointmentId);
  if (!target) {
    return { ok: false, message: 'Appointment could not be found.' };
  }

  const perms = canMemberManageAppointment(target, referenceDate);
  if (!perms.canReschedule) {
    return { ok: false, message: perms.restrictionReason ?? 'Appointment cannot be rescheduled.' };
  }

  const trainers = createMockAssignedTrainers({ referenceDate });
  const trainer = trainers.find((t) => t.id === target.trainerId);

  const check = validateMemberAppointmentSlot({
    hasActiveMembership: context.hasActiveMembership ?? true,
    trainer,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    type: target.type,
    branchName: input.branchName,
    memberAppointments: existingList,
    excludeAppointmentId: target.id,
    referenceDate,
  });

  if (!check.ok) {
    return { ok: false, message: check.message };
  }

  const updated: MemberAppointmentRecord = {
    ...target,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    branchName: input.branchName,
    locationDetail:
      input.branchName === 'Kazanchis Branch'
        ? 'Studio Floor 2'
        : 'Strength & Coaching Zone B',
    memberNote:
      input.memberNote !== undefined
        ? input.memberNote?.trim() || null
        : target.memberNote,
    // Reset to Pending Confirmation once rescheduled (SRS FR-APT-05).
    status: 'PENDING_CONFIRMATION',
  };

  upsertMockMemberAppointment(context.memberId, context.gymId, updated);

  return {
    ok: true,
    appointment: updated,
    message: 'Reschedule request submitted for trainer confirmation (demo).',
  };
}

export async function cancelMemberAppointment(
  context: {
    memberId: string;
    gymId: string;
  },
  input: CancelAppointmentInput,
  referenceDate: Date = new Date()
): Promise<MemberAppointmentMutationResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Appointment cancellation is not connected to a live backend API yet.',
    };
  }

  const existingList = getMockAppointmentsForMember({
    memberId: context.memberId,
    gymId: context.gymId,
    referenceDate,
  }).filter((apt) => apt.memberId === context.memberId && apt.gymId === context.gymId);

  const target = existingList.find((apt) => apt.id === input.appointmentId);
  if (!target) {
    return { ok: false, message: 'Appointment could not be found.' };
  }

  const perms = canMemberManageAppointment(target, referenceDate);
  if (!perms.canCancel) {
    return { ok: false, message: perms.restrictionReason ?? 'Appointment cannot be cancelled.' };
  }

  const reason = input.reason.trim();
  if (reason.length < 3) {
    return {
      ok: false,
      message: 'Please provide a brief cancellation reason (at least 3 characters).',
    };
  }

  const cancelled: MemberAppointmentRecord = {
    ...target,
    status: 'CANCELLED',
    cancellationReason: `Cancelled by member: ${reason.slice(0, 200)}`,
  };

  upsertMockMemberAppointment(context.memberId, context.gymId, cancelled);

  return {
    ok: true,
    appointment: cancelled,
    message: 'Appointment cancelled in demo schedule.',
  };
}
