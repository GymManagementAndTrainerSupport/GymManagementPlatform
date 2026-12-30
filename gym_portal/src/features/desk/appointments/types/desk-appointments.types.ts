import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import type {
  AppointmentAvailabilityWindow,
  AppointmentInterval,
  AppointmentStatus,
  AppointmentType,
} from '@/shared/utils/appointment-meta';

export type {
  AppointmentAvailabilityWindow,
  AppointmentInterval,
  AppointmentStatus,
  AppointmentType,
};

export type DeskAppointmentsFilter = 'all' | 'today' | 'upcoming' | 'completed' | 'cancelled';

export type DeskAppointmentsQuery = {
  search: string;
  filter: DeskAppointmentsFilter;
  page: number;
};

export type DeskBranchScheduleHours = {
  branchId: string;
  branchName: string;
  isActive: boolean;
  openTime: string;
  closeTime: string;
};

export type DeskAppointmentTrainer = {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  specialty: string;
  branchNames: string[];
  availabilityWindows: AppointmentAvailabilityWindow[];
};

/** Aligned with SRS FR-APT-03, FR-APT-04, FR-APT-05, and FR-APT-07. */
export type DeskAppointmentRecord = {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  memberPhone: string;
  memberAvatarUrl: string | null;
  memberMembershipStatus: SharedMembershipStatus;
  trainerId: string;
  trainerName: string;
  trainerInitials: string;
  trainerAvatarUrl: string | null;
  trainerSpecialty: string;
  type: AppointmentType;
  purpose: string;
  date: string;
  startTime: string;
  endTime: string;
  branchName: string;
  status: AppointmentStatus;
  cancellationReason: string | null;
  bookedBy: string;
  createdAt: string;
  updatedAt: string;
};

export type DeskAppointmentsPageData = {
  generatedAt: string;
  todayDate: string;
  gym: {
    id: string;
    name: string;
  };
  branches: DeskBranchScheduleHours[];
  members: DeskMemberRecord[];
  trainers: DeskAppointmentTrainer[];
  trainerBaselineBusySlots: Record<string, AppointmentInterval[]>;
  appointments: DeskAppointmentRecord[];
  source: 'mock' | 'api';
};

export type BookDeskAppointmentInput = {
  memberId: string;
  trainerId: string;
  branchName: string;
  date: string;
  startTime: string;
  endTime: string;
  type: AppointmentType;
  purpose: string;
};

export type DeskAppointmentMutationResult =
  | { ok: true; appointment: DeskAppointmentRecord; message: string }
  | { ok: false; message: string };
