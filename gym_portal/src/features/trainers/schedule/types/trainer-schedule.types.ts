import type {
  AppointmentStatus,
  AppointmentType,
} from '../../dashboard/types/trainer-dashboard.types';

// Domain types for Trainer Portal Schedule & Appointments, aligned with SRS v2.0 (FR-APT,
// FR-TRN-03, FR-TRN-09). Reuses AppointmentType and AppointmentStatus from trainer-dashboard.

export type ScheduleTab = 'schedule' | 'appointments' | 'availability';

export type CalendarViewMode = 'day' | 'week';

/** Monday-first ordering helper uses JS Date.getDay() values (0 = Sun .. 6 = Sat). */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ScheduledAppointment = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberInitials: string;
  /** ISO calendar date YYYY-MM-DD in local/UTC schedule context. */
  date: string;
  /** 24-hour HH:mm. */
  startTime: string;
  /** 24-hour HH:mm. */
  endTime: string;
  type: AppointmentType;
  branchName: string;
  status: AppointmentStatus;
  note?: string;
};

export type AvailabilitySlot = {
  id: string;
  trainerId: string;
  gymId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  branchName: string;
  /** True = open coaching window; false = blocked / unavailable period. */
  isAvailable: boolean;
  label?: string;
};

export type ScheduleMemberOption = {
  id: string;
  fullName: string;
  initials: string;
  branchName: string;
};

export type ScheduleData = {
  appointments: ScheduledAppointment[];
  availability: AvailabilitySlot[];
  members: ScheduleMemberOption[];
  branches: string[];
  todayDate: string;
  source: 'mock' | 'api';
};

export type ScheduleTrainerContext = { trainerId: string; gymId: string | undefined };

export type AppointmentInput = {
  memberId: string;
  date: string;
  startTime: string;
  endTime: string;
  type: AppointmentType;
  branchName: string;
  note: string;
};

export type AppointmentFieldErrors = Partial<
  Record<'memberId' | 'date' | 'startTime' | 'endTime' | 'type' | 'branchName' | 'conflict', string>
>;

export type AvailabilityInput = {
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  branchName: string;
  isAvailable: boolean;
  label: string;
};

export type AvailabilityFieldErrors = Partial<
  Record<'dayOfWeek' | 'startTime' | 'endTime' | 'branchName' | 'overlap', string>
>;
