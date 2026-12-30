import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';

export interface ManagerMembershipHistoryEntry {
  id: string;
  planName: string;
  branchName: string;
  period: 'monthly' | 'yearly';
  price: number;
  currency: string;
  startsAt: string;
  expiresAt: string;
  status: SharedMembershipStatus;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancelledByName: string | null;
}

export interface ManagerTrainingAssignment {
  trainerName: string;
  branchName: string;
  assignedAt: string;
  status: 'ACTIVE' | 'ENDED';
}

export interface ManagerMembershipCancellation {
  cancelledAt: string;
  reason: string;
  cancelledByName: string;
}

/**
 * Manager-facing member record extending the shared front-desk member shape
 * with administrative oversight data (registration, account activity, history,
 * training assignment metadata, and cancellation details).
 */
export interface ManagerMemberRecord extends DeskMemberRecord {
  registeredAt: string;
  lastLoginAt: string | null;
  lastActivityAt: string | null;
  trainingAssignment: ManagerTrainingAssignment | null;
  membershipHistory: ManagerMembershipHistoryEntry[];
  cancellation: ManagerMembershipCancellation | null;
}

export interface ManagerMembersData {
  gym: {
    id: string;
    name: string;
  };
  members: ManagerMemberRecord[];
  branches: string[];
  generatedAt: string;
  source: 'mock' | 'api';
}

export interface CancelManagerMembershipInput {
  memberId: string;
  reason: string;
}

export type CancelManagerMembershipResult =
  | {
      ok: true;
      member: ManagerMemberRecord;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
      fieldError?: string;
    };
