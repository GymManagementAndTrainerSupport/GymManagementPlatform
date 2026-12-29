import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { validateDeskAppointmentSlot } from '../lib/desk-appointment-rules';
import {
  getMockDeskAppointmentTrainers,
  getMockDeskBranchHours,
  getMockTrainerBaselineBusySlots,
  getOrSeedGymAppointmentsStore,
} from '../mocks/desk-appointments.mock';
import type {
  BookDeskAppointmentInput,
  DeskAppointmentMutationResult,
  DeskAppointmentRecord,
  DeskAppointmentsPageData,
} from '../types/desk-appointments.types';

// Receptionist Appointments data-access layer (view & book per SRS FR-APT-03, FR-APT-04, FR-APT-07).
//
// TODO(api): gym_services does not yet expose receptionist appointment endpoints.
// When Module 8 ships, replace the `isMockDataEnabled()` branches below with authenticated
// `apiClient` calls scoped to the active gym:
//   GET   /appointments?branchId=...&status=...
//   GET   /trainers/availability?branchId=...&date=...
//   POST  /appointments

export class DeskAppointmentsUnavailableError extends Error {
  constructor(message = 'Appointments service is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskAppointmentsUnavailableError';
  }
}

function resolveGymIdentity(context: { gymId?: string; gymName?: string }) {
  const gymId = context.gymId ?? 'mock-gym-a';
  const gymName = context.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A');
  return { gymId, gymName };
}

export async function getDeskAppointmentsData(context: {
  gymId?: string;
  gymName?: string;
  receptionistName?: string;
  referenceDate?: Date;
}): Promise<DeskAppointmentsPageData> {
  if (!isMockDataEnabled()) {
    throw new DeskAppointmentsUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const todayDate = now.toISOString().slice(0, 10);
  const { gymId, gymName } = resolveGymIdentity(context);
  const receptionistName = context.receptionistName ?? 'Hana Receptionist';

  const membersDataset = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  });
  const store = getOrSeedGymAppointmentsStore({
    gymId: membersDataset.gym.id,
    gymName: membersDataset.gym.name,
    receptionistName,
    referenceDate: now,
  });

  return {
    generatedAt: now.toISOString(),
    todayDate,
    gym: membersDataset.gym,
    branches: getMockDeskBranchHours(membersDataset.gym.id),
    members: membersDataset.members.filter((m) => m.gymId === membersDataset.gym.id),
    trainers: getMockDeskAppointmentTrainers(membersDataset.gym.id),
    trainerBaselineBusySlots: getMockTrainerBaselineBusySlots(membersDataset.gym.id, todayDate),
    appointments: [...store.appointments],
    source: 'mock',
  };
}

export async function bookDeskAppointment(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: BookDeskAppointmentInput
): Promise<DeskAppointmentMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskAppointmentsUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const todayDate = now.toISOString().slice(0, 10);
  const { gymId, gymName } = resolveGymIdentity(context);
  const receptionistName = context.receptionistName ?? 'Hana Receptionist';

  const membersDataset = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  });
  const members = membersDataset.members.filter((m) => m.gymId === membersDataset.gym.id);
  const branches = getMockDeskBranchHours(membersDataset.gym.id);
  const trainers = getMockDeskAppointmentTrainers(membersDataset.gym.id);
  const baselineBusySlots = getMockTrainerBaselineBusySlots(membersDataset.gym.id, todayDate);
  const store = getOrSeedGymAppointmentsStore({
    gymId: membersDataset.gym.id,
    gymName: membersDataset.gym.name,
    receptionistName,
    referenceDate: now,
  });

  const member = members.find((m) => m.id === input.memberId);
  const trainer = trainers.find((t) => t.id === input.trainerId);
  const branch = branches.find((b) => b.branchName === input.branchName);

  const check = validateDeskAppointmentSlot({
    member,
    trainer,
    branch,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    type: input.type,
    purpose: input.purpose,
    appointments: store.appointments,
    baselineBusySlots,
    referenceDate: now,
  });

  if (!check.ok) {
    return { ok: false, message: check.message };
  }

  store.seq += 1;
  const nowIso = now.toISOString();
  const created: DeskAppointmentRecord = {
    id: `desk-apt-${store.seq}`,
    gymId: membersDataset.gym.id,
    memberId: member!.id,
    memberName: member!.fullName,
    memberCode: member!.memberCode,
    memberPhone: member!.phone,
    memberAvatarUrl: member!.avatarUrl,
    memberMembershipStatus: member!.membershipStatus,
    trainerId: trainer!.id,
    trainerName: trainer!.fullName,
    trainerInitials: trainer!.initials,
    trainerAvatarUrl: trainer!.avatarUrl,
    trainerSpecialty: trainer!.specialty,
    type: input.type,
    purpose: input.purpose.trim(),
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    branchName: branch!.branchName,
    status: 'CONFIRMED',
    cancellationReason: null,
    bookedBy: receptionistName,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.appointments = [created, ...store.appointments];

  return {
    ok: true,
    appointment: created,
    message: `Booked ${created.memberName} with ${created.trainerName} on ${created.date} (${created.startTime}–${created.endTime}).`,
  };
}
