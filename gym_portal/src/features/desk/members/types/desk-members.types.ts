import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';

export type DeskAccountStatus = 'ACTIVE' | 'PENDING_FIRST_LOGIN' | 'DEACTIVATED';
export type DeskMemberGender = 'FEMALE' | 'MALE' | 'NOT_SPECIFIED';
export type DeskMemberSort = 'name' | 'expiry-soonest' | 'code';

/**
 * Receptionist-facing member summary scoped strictly to front-desk permissions
 * (FR-MEM-04..17, FR-TRN-02). Excludes private trainer notes and sensitive health records (FR-PRG-09).
 */
export interface DeskMemberRecord {
  id: string;
  gymId: string;
  memberCode: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string;
  email: string | null;
  gender: DeskMemberGender;
  dateOfBirth: string | null;
  accountStatus: DeskAccountStatus;
  branchName: string;
  membershipPlanName: string | null;
  membershipStatus: SharedMembershipStatus;
  membershipStartsAt: string | null;
  membershipExpiresAt: string | null;
  daysUntilExpiry: number | null;
  assignedTrainerName: string | null;
}

export interface DeskMembersQuery {
  search: string;
  status: 'all' | SharedMembershipStatus;
  branch: string;
  sort: DeskMemberSort;
  page: number;
}

export interface DeskMembersDataset {
  gym: {
    id: string;
    name: string;
  };
  members: DeskMemberRecord[];
}

export interface DeskMembersData {
  gym: DeskMembersDataset['gym'];
  members: DeskMemberRecord[];
  branches: string[];
  generatedAt: string;
  source: 'mock' | 'api';
}
