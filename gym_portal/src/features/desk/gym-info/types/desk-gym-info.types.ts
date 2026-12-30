import type { OpeningHours, TimeRange, Weekday } from '@/features/gym-directory';

export type DeskGymStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export type DeskBranchStatus = 'ACTIVE' | 'TEMPORARILY_CLOSED' | 'INACTIVE';

export type DeskSpecialHoursEntry = {
  id: string;
  title: string;
  dateLabel: string;
  kind: 'SPECIAL_HOURS' | 'TEMPORARY_CLOSURE';
  hoursLabel: string;
  note: string | null;
};

export type DeskContactEntry = {
  id: string;
  roleLabel: string;
  name: string;
  phone: string;
  email: string | null;
  note?: string | null;
};

export type DeskGymOverviewInfo = {
  id: string;
  name: string;
  logoUrl: string | null;
  logoAlt: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  websiteUrl: string | null;
  websiteLabel: string | null;
  address: string | null;
  status: DeskGymStatus;
};

export type DeskAssignedBranchInfo = {
  id: string;
  gymId: string;
  name: string;
  address: string;
  locationLabel: string;
  phone: string | null;
  email: string | null;
  status: DeskBranchStatus;
  openingHours: OpeningHours;
  facilities: string[];
  services: string[];
  specialHours: DeskSpecialHoursEntry[];
};

export type DeskImportantContacts = {
  gymManagement: DeskContactEntry;
  branchManager: DeskContactEntry;
  emergency: DeskContactEntry | null;
};

export type DeskGymInformationData = {
  generatedAt: string;
  receptionist: {
    id: string;
    fullName: string;
    branchId: string;
    branchName: string;
  };
  gym: DeskGymOverviewInfo;
  branch: DeskAssignedBranchInfo;
  contacts: DeskImportantContacts;
  source: 'mock' | 'api';
};

export type FormattedWeeklyScheduleRow = {
  day: Weekday;
  dayLabel: string;
  isClosed: boolean;
  ranges: TimeRange[];
  hoursLabel: string;
};
