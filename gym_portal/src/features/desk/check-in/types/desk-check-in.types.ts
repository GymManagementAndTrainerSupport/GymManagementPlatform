import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import type { DeskBranchOption } from '@/features/desk/members';

export type DeskCheckInMethod = 'SELF_SERVICE_QR' | 'MEMBER_CODE' | 'MEMBER_QR_SCAN';

export type DeskCheckInOutcome =
  | 'ACCEPTED'
  | 'AWAITING_CONFIRMATION'
  | 'INVALID_QR'
  | 'EXPIRED_QR_TOKEN'
  | 'MEMBER_NOT_FOUND'
  | 'ACCOUNT_DEACTIVATED'
  | 'EXPIRED_MEMBERSHIP'
  | 'INACTIVE_MEMBERSHIP'
  | 'NOT_STARTED_MEMBERSHIP'
  | 'BRANCH_INELIGIBLE'
  | 'DUPLICATE_WITHIN_60S';

export interface DeskCheckInEligibleMember {
  id: string;
  gymId: string;
  memberCode: string;
  fullName: string;
  accountStatus: 'ACTIVE' | 'PENDING_FIRST_LOGIN' | 'DEACTIVATED';
  membershipId: string | null;
  membershipPlanName: string | null;
  membershipStatus: SharedMembershipStatus;
  membershipStartsAt: string | null;
  membershipExpiresAt: string | null;
  branchCoverageLabel: string;
  allowedBranchNames: string[];
}

export interface BranchQrCredential {
  branchId: string;
  branchName: string;
  gymId: string;
  qrString: string;
  issuedAt: string;
  expiresAt: string;
  ttlSeconds: number;
  isDemoCredential: true;
}

export interface DeskCheckInFeedItem {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  branchName: string;
  method: DeskCheckInMethod;
  checkedInAt: string;
  isNewlyRecorded?: boolean;
}

export interface DeskCheckInEvaluation {
  status: 'ACCEPTED' | 'REJECTED' | 'PENDING_CONFIRMATION';
  outcome: DeskCheckInOutcome;
  method: DeskCheckInMethod;
  branchName: string;
  evaluatedAt: string;
  memberName: string | null;
  memberCode: string | null;
  membershipPlanName: string | null;
  membershipStatus: SharedMembershipStatus | null;
  membershipExpiresAt: string | null;
  branchEligible: boolean | null;
  reason: string;
  feedEntry: DeskCheckInFeedItem | null;
}

export interface DeskCheckInDemoSample {
  id: string;
  label: string;
  memberCode: string;
  note: string;
}

export interface DeskCheckInPageData {
  gym: {
    id: string;
    name: string;
  };
  branches: DeskBranchOption[];
  defaultBranchId: string;
  initialBranchQr: BranchQrCredential;
  feed: DeskCheckInFeedItem[];
  demoSamples: DeskCheckInDemoSample[];
  generatedAt: string;
  source: 'mock' | 'api';
}
