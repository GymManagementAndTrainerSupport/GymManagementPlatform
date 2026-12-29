// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Appointment endpoints are not yet implemented in gym_services.
// Kept in memory on globalThis so booking, rescheduling, and cancellations survive navigation
// during dev. Never imported directly by UI components; consumed only via
// desk-appointments.service.ts.
import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { AppointmentInterval } from '@/shared/utils/appointment-meta';
import { addDaysIso, type DayOfWeek } from '@/shared/utils/calendar-week';
import type {
  DeskAppointmentRecord,
  DeskAppointmentTrainer,
  DeskBranchScheduleHours,
} from '../types/desk-appointments.types';

type GymAppointmentsStore = {
  gymId: string;
  gymName: string;
  appointments: DeskAppointmentRecord[];
  seq: number;
};

const ALL_WEEK: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];
const MON_TO_SAT: DayOfWeek[] = [1, 2, 3, 4, 5, 6];

const gymStores: Map<string, GymAppointmentsStore> = ((
  globalThis as { __mockDeskAppointmentsStores?: Map<string, GymAppointmentsStore> }
).__mockDeskAppointmentsStores ??= new Map());

export function getMockDeskBranchHours(gymId: string): DeskBranchScheduleHours[] {
  if (gymId === 'mock-gym-b') {
    return [
      {
        branchId: 'branch-b-piassa',
        branchName: 'Piassa Branch',
        isActive: true,
        openTime: '06:00',
        closeTime: '21:00',
      },
    ];
  }

  return [
    {
      branchId: 'branch-a-bole',
      branchName: 'Bole Main Branch',
      isActive: true,
      openTime: '06:00',
      closeTime: '22:00',
    },
    {
      branchId: 'branch-a-kazanchis',
      branchName: 'Kazanchis Branch',
      isActive: true,
      openTime: '06:30',
      closeTime: '21:30',
    },
  ];
}

export function getMockDeskAppointmentTrainers(gymId: string): DeskAppointmentTrainer[] {
  if (gymId === 'mock-gym-b') {
    return [
      {
        id: 'trainer-b-dawit',
        fullName: 'Dawit Coach',
        initials: 'DC',
        avatarUrl: null,
        specialty: 'Functional Strength & Mobility',
        branchNames: ['Piassa Branch'],
        availabilityWindows: ALL_WEEK.flatMap((dayOfWeek) => [
          { dayOfWeek, branchName: 'Piassa Branch', startTime: '08:00', endTime: '12:00' },
          { dayOfWeek, branchName: 'Piassa Branch', startTime: '15:00', endTime: '20:00' },
        ]),
      },
    ];
  }

  return [
    {
      id: 'trainer-a-yonas',
      fullName: 'Yonas Trainer',
      initials: 'YT',
      avatarUrl: null,
      specialty: 'Strength & Hypertrophy',
      branchNames: ['Bole Main Branch'],
      availabilityWindows: ALL_WEEK.flatMap((dayOfWeek) => [
        { dayOfWeek, branchName: 'Bole Main Branch', startTime: '07:00', endTime: '13:00' },
        { dayOfWeek, branchName: 'Bole Main Branch', startTime: '15:00', endTime: '20:00' },
      ]),
    },
    {
      id: 'trainer-a-tigist',
      fullName: 'Tigist Coach',
      initials: 'TC',
      avatarUrl: null,
      specialty: 'Body Composition & Conditioning',
      branchNames: ['Kazanchis Branch'],
      availabilityWindows: ALL_WEEK.flatMap((dayOfWeek) => [
        { dayOfWeek, branchName: 'Kazanchis Branch', startTime: '07:30', endTime: '13:00' },
        { dayOfWeek, branchName: 'Kazanchis Branch', startTime: '14:00', endTime: '20:00' },
      ]),
    },
    {
      id: 'trainer-a-hanna',
      fullName: 'Hanna Coach',
      initials: 'HC',
      avatarUrl: null,
      specialty: 'Mobility & Metabolic Training',
      branchNames: ['Bole Main Branch'],
      availabilityWindows: MON_TO_SAT.flatMap((dayOfWeek) => [
        { dayOfWeek, branchName: 'Bole Main Branch', startTime: '09:00', endTime: '13:00' },
        { dayOfWeek, branchName: 'Bole Main Branch', startTime: '15:00', endTime: '19:00' },
      ]),
    },
  ];
}

export function getMockTrainerBaselineBusySlots(
  gymId: string,
  todayIso: string
): Record<string, AppointmentInterval[]> {
  if (gymId === 'mock-gym-b') {
    return {};
  }
  return {
    'trainer-a-yonas': [
      {
        date: addDaysIso(todayIso, 2),
        startTime: '11:00',
        endTime: '12:00',
        status: 'CONFIRMED',
      },
    ],
  };
}

function makeSeedAppointment(args: {
  id: string;
  gymId: string;
  member: DeskMemberRecord;
  trainer: DeskAppointmentTrainer;
  branchName: string;
  type: DeskAppointmentRecord['type'];
  purpose: string;
  date: string;
  startTime: string;
  endTime: string;
  status: DeskAppointmentRecord['status'];
  cancellationReason?: string | null;
  bookedBy: string;
  createdAt: string;
}): DeskAppointmentRecord {
  return {
    id: args.id,
    gymId: args.gymId,
    memberId: args.member.id,
    memberName: args.member.fullName,
    memberCode: args.member.memberCode,
    memberPhone: args.member.phone,
    memberAvatarUrl: args.member.avatarUrl,
    memberMembershipStatus: args.member.membershipStatus,
    trainerId: args.trainer.id,
    trainerName: args.trainer.fullName,
    trainerInitials: args.trainer.initials,
    trainerAvatarUrl: args.trainer.avatarUrl,
    trainerSpecialty: args.trainer.specialty,
    type: args.type,
    purpose: args.purpose,
    date: args.date,
    startTime: args.startTime,
    endTime: args.endTime,
    branchName: args.branchName,
    status: args.status,
    cancellationReason: args.cancellationReason ?? null,
    bookedBy: args.bookedBy,
    createdAt: args.createdAt,
    updatedAt: args.createdAt,
  };
}

function seedAppointments(args: {
  gymId: string;
  gymName: string;
  receptionistName: string;
  todayIso: string;
  referenceDate: Date;
}): DeskAppointmentRecord[] {
  const members = createMockDeskMembersDataset({
    gymId: args.gymId,
    gymName: args.gymName,
    referenceDate: args.referenceDate,
  }).members.filter((m) => m.gymId === args.gymId);

  const trainers = getMockDeskAppointmentTrainers(args.gymId);
  const byMember = (id: string) => members.find((m) => m.id === id) ?? members[0];
  const byTrainer = (id: string) => trainers.find((t) => t.id === id) ?? trainers[0];
  const nowIso = args.referenceDate.toISOString();

  if (args.gymId === 'mock-gym-b') {
    const kebede = byMember('desk-mem-b1');
    const dawitCoach = byTrainer('trainer-b-dawit');
    return [
      makeSeedAppointment({
        id: 'desk-apt-b1',
        gymId: args.gymId,
        member: kebede,
        trainer: dawitCoach,
        branchName: 'Piassa Branch',
        type: 'TRAINING_SESSION',
        purpose: 'Upper-body strength check-in',
        date: addDaysIso(args.todayIso, 1),
        startTime: '09:00',
        endTime: '10:00',
        status: 'CONFIRMED',
        bookedBy: args.receptionistName,
        createdAt: nowIso,
      }),
    ];
  }

  const yonas = byTrainer('trainer-a-yonas');
  const tigist = byTrainer('trainer-a-tigist');
  const hanna = byTrainer('trainer-a-hanna');

  return [
    makeSeedAppointment({
      id: 'desk-apt-101',
      gymId: args.gymId,
      member: byMember('desk-mem-1'),
      trainer: yonas,
      branchName: 'Bole Main Branch',
      type: 'TRAINING_SESSION',
      purpose: 'Upper-body hypertrophy progression',
      date: args.todayIso,
      startTime: '08:00',
      endTime: '09:00',
      status: 'COMPLETED',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-102',
      gymId: args.gymId,
      member: byMember('desk-mem-2'),
      trainer: yonas,
      branchName: 'Bole Main Branch',
      type: 'ASSESSMENT',
      purpose: 'Monthly body composition check',
      date: args.todayIso,
      startTime: '10:00',
      endTime: '10:30',
      status: 'CONFIRMED',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-103',
      gymId: args.gymId,
      member: byMember('desk-mem-3'),
      trainer: tigist,
      branchName: 'Kazanchis Branch',
      type: 'CONSULTATION',
      purpose: 'Endurance recovery consultation',
      date: args.todayIso,
      startTime: '14:00',
      endTime: '14:45',
      status: 'PENDING_CONFIRMATION',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-104',
      gymId: args.gymId,
      member: byMember('desk-mem-7'),
      trainer: hanna,
      branchName: 'Bole Main Branch',
      type: 'TRAINING_SESSION',
      purpose: 'Core stability & kettlebell session',
      date: args.todayIso,
      startTime: '16:00',
      endTime: '17:00',
      status: 'CONFIRMED',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-105',
      gymId: args.gymId,
      member: byMember('desk-mem-12'),
      trainer: yonas,
      branchName: 'Bole Main Branch',
      type: 'TRAINING_SESSION',
      purpose: 'Lower-body squat progression',
      date: args.todayIso,
      startTime: '11:00',
      endTime: '12:00',
      status: 'CANCELLED',
      cancellationReason: 'Member asked to move the session to later this week.',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-106',
      gymId: args.gymId,
      member: byMember('desk-mem-5'),
      trainer: yonas,
      branchName: 'Bole Main Branch',
      type: 'TRAINING_SESSION',
      purpose: 'Strength cycle pacing review',
      date: addDaysIso(args.todayIso, 1),
      startTime: '09:00',
      endTime: '10:00',
      status: 'CONFIRMED',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-107',
      gymId: args.gymId,
      member: byMember('desk-mem-10'),
      trainer: tigist,
      branchName: 'Kazanchis Branch',
      type: 'ASSESSMENT',
      purpose: 'Quarterly mobility & posture check',
      date: addDaysIso(args.todayIso, 2),
      startTime: '15:00',
      endTime: '15:30',
      status: 'PENDING_CONFIRMATION',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-108',
      gymId: args.gymId,
      member: byMember('desk-mem-9'),
      trainer: yonas,
      branchName: 'Bole Main Branch',
      type: 'TRAINING_SESSION',
      purpose: 'Full-body strength onboarding',
      date: addDaysIso(args.todayIso, -2),
      startTime: '09:00',
      endTime: '10:00',
      status: 'COMPLETED',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
    makeSeedAppointment({
      id: 'desk-apt-109',
      gymId: args.gymId,
      member: byMember('desk-mem-2'),
      trainer: hanna,
      branchName: 'Bole Main Branch',
      type: 'CONSULTATION',
      purpose: 'Recovery & mobility goal check-in',
      date: addDaysIso(args.todayIso, -3),
      startTime: '17:00',
      endTime: '17:45',
      status: 'CANCELLED',
      cancellationReason: 'Work travel conflict.',
      bookedBy: args.receptionistName,
      createdAt: nowIso,
    }),
  ];
}

export function getOrSeedGymAppointmentsStore(args: {
  gymId: string;
  gymName: string;
  receptionistName: string;
  referenceDate?: Date;
}): GymAppointmentsStore {
  const existing = gymStores.get(args.gymId);
  if (existing) return existing;

  const ref = args.referenceDate ?? new Date();
  const todayIso = ref.toISOString().slice(0, 10);
  const store: GymAppointmentsStore = {
    gymId: args.gymId,
    gymName: args.gymName,
    appointments: seedAppointments({
      gymId: args.gymId,
      gymName: args.gymName,
      receptionistName: args.receptionistName,
      todayIso,
      referenceDate: ref,
    }),
    seq: 200,
  };
  gymStores.set(args.gymId, store);
  return store;
}

export function resetMockDeskAppointmentsForTest(): void {
  gymStores.clear();
}
