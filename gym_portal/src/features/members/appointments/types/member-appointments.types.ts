import type { AppointmentStatus, AppointmentType } from '@/shared/utils/appointment-meta';
import type { DayOfWeek } from '@/shared/utils/calendar-week';

export type { AppointmentStatus, AppointmentType, DayOfWeek };

export type TrainerAvailabilityWindow = {
  dayOfWeek: DayOfWeek;
  branchName: string;
  startTime: string;
  endTime: string;
};

export type TrainerBusySlot = {
  date: string;
  startTime: string;
  endTime: string;
  label: string;
};

export type AssignedTrainerOption = {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  specialty: string;
  branchNames: string[];
  availabilityWindows: TrainerAvailabilityWindow[];
  busySlots: TrainerBusySlot[];
};

/** Aligned with SRS FR-APT-02, FR-APT-05, FR-APT-07. */
export type MemberAppointmentRecord = {
  id: string;
  memberId: string;
  gymId: string;
  trainerId: string;
  trainerName: string;
  trainerInitials: string;
  trainerAvatarUrl: string | null;
  title: string;
  type: AppointmentType;
  date: string;
  startTime: string;
  endTime: string;
  branchName: string;
  locationDetail: string;
  status: AppointmentStatus;
  trainerInstructions: string | null;
  memberNote: string | null;
  cancellationReason: string | null;
  createdAt: string;
};

export type MemberAppointmentsPageData = {
  generatedAt: string;
  todayDate: string;
  memberId: string;
  memberName: string;
  gymId: string;
  gymName: string;
  hasActiveMembership: boolean;
  assignedTrainers: AssignedTrainerOption[];
  appointments: MemberAppointmentRecord[];
  source: 'mock' | 'api';
};

export type BookAppointmentInput = {
  trainerId: string;
  type: AppointmentType;
  date: string;
  startTime: string;
  endTime: string;
  branchName: string;
  memberNote?: string | null;
};

export type RescheduleAppointmentInput = {
  appointmentId: string;
  date: string;
  startTime: string;
  endTime: string;
  branchName: string;
  memberNote?: string | null;
};

export type CancelAppointmentInput = {
  appointmentId: string;
  reason: string;
};

export type MemberAppointmentMutationResult =
  | { ok: true; appointment: MemberAppointmentRecord; message: string }
  | { ok: false; message: string };
