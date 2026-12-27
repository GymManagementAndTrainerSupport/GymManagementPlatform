// Domain types for Member Portal – My Membership page, aligned with SRS v2.0
// (FR-MEM-01..17, FR-PAY-01..06, FR-ATT-05..10).
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';

export type MembershipBillingPeriod = 'MONTHLY' | 'YEARLY';

export type MembershipPaymentStatus = 'PAID' | 'PENDING' | 'FAILED';

export type MemberMembershipDetails = {
  id: string;
  memberId: string;
  gymId: string;
  gymName: string;
  gymLogoUrl: string | null;
  memberName: string;
  memberAvatarUrl: string | null;
  /** Gym-scoped identifier matching SRS FR-MEM-04 (e.g. "SGA-4821"). */
  memberCode: string;
  planId: string;
  planName: string;
  billingPeriod: MembershipBillingPeriod;
  feeAmount: number;
  currency: string;
  branchCoverageLabel: string;
  allowedBranchNames: string[];
  status: SharedMembershipStatus;
  startedAt: string;
  expiresAt: string;
  daysRemaining: number;
  latestPaymentStatus: MembershipPaymentStatus | null;
  latestReceiptNumber: string | null;
};

export type RenewalPlanOption = {
  id: string;
  name: string;
  billingPeriod: MembershipBillingPeriod;
  feeAmount: number;
  currency: string;
  branchCoverageLabel: string;
  allowedBranchNames: string[];
  description: string;
  isCurrentPlan: boolean;
};

export type RenewalEligibility = {
  eligible: boolean;
  reason: string | null;
  suggestedStartDate: string;
  projectedEndDateByPeriod: Record<MembershipBillingPeriod, string>;
};

export type MemberQrPayload = {
  version: 1;
  kind: 'MEMBER_DEMO_PASS';
  token: string;
  memberCode: string;
  membershipId: string;
  gymId: string;
  issuedAt: string;
  expiresAt: string;
};

export type MemberQrCredential = {
  payload: MemberQrPayload;
  /** Compact serialized string encoded inside the QR matrix. */
  qrString: string;
  ttlSeconds: number;
  isDemoCredential: true;
};

export type QrVerificationOutcome =
  | 'ACTIVE_SUCCESS'
  | 'EXPIRED_MEMBERSHIP'
  | 'EXPIRED_QR_TOKEN'
  | 'INVALID_QR'
  | 'WRONG_BRANCH'
  | 'INACTIVE_STATUS';

export type QrVerificationCheckStep = {
  step: string;
  passed: boolean;
  detail: string;
};

export type QrVerificationResult = {
  ok: boolean;
  outcome: QrVerificationOutcome;
  headline: string;
  reason: string;
  verifiedAt: string;
  branchName: string;
  evaluatedPayload: MemberQrPayload | null;
  checks: QrVerificationCheckStep[];
  memberSummary: {
    fullName: string;
    memberCode: string;
    planName: string;
    status: SharedMembershipStatus;
    expiresAt: string;
  } | null;
  isDemoSimulation: true;
};

export type SimulatedRenewalOutcome = 'PAID' | 'FAILED' | 'CANCELLED';

export type RenewalTransactionResult = {
  ok: boolean;
  outcome: SimulatedRenewalOutcome;
  reference: string;
  receiptNumber: string | null;
  amount: number;
  currency: string;
  planName: string;
  message: string;
  processedAt: string;
  isSimulated: true;
  updatedMembership?: MemberMembershipDetails;
};

export type MemberMembershipPageData = {
  generatedAt: string;
  source: 'mock' | 'api';
  membership: MemberMembershipDetails | null;
  gymBranches: string[];
  renewalOptions: RenewalPlanOption[];
  renewalEligibility: RenewalEligibility | null;
  qrCredential: MemberQrCredential | null;
  expiredSampleQrString: string | null;
};
