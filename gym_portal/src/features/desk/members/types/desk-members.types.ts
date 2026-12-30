import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';

export type DeskAccountStatus = 'ACTIVE' | 'PENDING_FIRST_LOGIN' | 'DEACTIVATED';
export type DeskMemberGender = 'FEMALE' | 'MALE' | 'NOT_SPECIFIED';
export type DeskMemberSort = 'name' | 'expiry-soonest' | 'code';
export type DeskInviteMethod = 'PHONE' | 'EMAIL';
export type RegisterDeskMemberGender = 'FEMALE' | 'MALE';

export interface DeskBranchOption {
  id: string;
  name: string;
  isActive: boolean;
}

export interface DeskPlanOption {
  id: string;
  name: string;
  period: 'monthly' | 'yearly';
  price: number;
  currency: string;
  validAtAllBranches: boolean;
  branchIds: string[];
}

export interface DeskTrainerOption {
  id: string;
  name: string;
  branchIds: string[];
}

export interface RegisterDeskMemberInput {
  fullName: string;
  phone: string;
  email: string;
  gender: RegisterDeskMemberGender | '';
  dateOfBirth: string;
  branchId: string;
  inviteMethod: DeskInviteMethod;
  assignedTrainerId: string;
  sellPlan: boolean;
  planId: string;
  startDate: string;
}

export type RegisterDeskMemberFieldErrors = Partial<Record<keyof RegisterDeskMemberInput, string>>;

export type RegisterDeskMemberResult =
  | {
      ok: true;
      member: DeskMemberRecord;
      inviteMethod: DeskInviteMethod;
      temporaryPassword: string | null;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: RegisterDeskMemberFieldErrors;
    };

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
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
}

export interface DeskMembersData {
  gym: DeskMembersDataset['gym'];
  members: DeskMemberRecord[];
  branches: string[];
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
  generatedAt: string;
  source: 'mock' | 'api';
}
