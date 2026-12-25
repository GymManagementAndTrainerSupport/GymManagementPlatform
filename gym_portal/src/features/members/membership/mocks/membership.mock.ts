// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend membership, Chapa payment, and member QR APIs are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via membership service files.
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import type {
  MembershipBillingPeriod,
  MembershipPaymentStatus,
  RenewalPlanOption,
} from '../types/membership.types';

export type MockMembershipRecord = {
  id: string;
  memberId: string;
  gymId: string;
  gymName: string;
  gymLogoUrl: string | null;
  memberName: string;
  memberAvatarUrl: string | null;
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
  latestPaymentStatus: MembershipPaymentStatus | null;
  latestReceiptNumber: string | null;
};

export type MockGymMembershipContext = {
  records: MockMembershipRecord[];
  branches: string[];
  plans: Omit<RenewalPlanOption, 'isCurrentPlan'>[];
  receiptCounter: number;
};

function isoDateDaysOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(12, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

const mockStore = new Map<string, MockGymMembershipContext>();

function seedGymContext(options: {
  memberId: string;
  memberName: string;
  memberAvatarUrl?: string | null;
  gymId: string;
  gymName: string;
  referenceDate?: Date;
}): MockGymMembershipContext {
  const now = options.referenceDate ?? new Date();
  const branches = ['Bole Main Branch', 'Kazanchis Branch'];

  const activeRecord: MockMembershipRecord = {
    id: 'memship-demo-1',
    memberId: options.memberId,
    gymId: options.gymId,
    gymName: options.gymName,
    gymLogoUrl: null,
    memberName: options.memberName,
    memberAvatarUrl: options.memberAvatarUrl ?? null,
    memberCode: 'SGA-4821',
    planId: 'plan-all-monthly',
    planName: 'All-Branch Monthly',
    billingPeriod: 'MONTHLY',
    feeAmount: 2400,
    currency: 'ETB',
    branchCoverageLabel: 'All Branches',
    allowedBranchNames: branches,
    status: 'ACTIVE',
    startedAt: isoDateDaysOffset(now, -9),
    expiresAt: isoDateDaysOffset(now, 21),
    latestPaymentStatus: 'PAID',
    latestReceiptNumber: 'SGA-RCP-1042',
  };

  // Dedicated expired sample record inside the same gym for honest mock QR verification testing.
  const expiredSampleRecord: MockMembershipRecord = {
    id: 'memship-demo-expired',
    memberId: 'demo-member-expired-sample',
    gymId: options.gymId,
    gymName: options.gymName,
    gymLogoUrl: null,
    memberName: `${options.memberName} (Expired Sample)`,
    memberAvatarUrl: options.memberAvatarUrl ?? null,
    memberCode: 'SGA-9042',
    planId: 'plan-single-monthly',
    planName: 'Bole Main Monthly',
    billingPeriod: 'MONTHLY',
    feeAmount: 1900,
    currency: 'ETB',
    branchCoverageLabel: 'Bole Main Branch',
    allowedBranchNames: ['Bole Main Branch'],
    status: 'EXPIRED',
    startedAt: isoDateDaysOffset(now, -37),
    expiresAt: isoDateDaysOffset(now, -7),
    latestPaymentStatus: 'PAID',
    latestReceiptNumber: 'SGA-RCP-0881',
  };

  const plans: Omit<RenewalPlanOption, 'isCurrentPlan'>[] = [
    {
      id: 'plan-all-monthly',
      name: 'All-Branch Monthly',
      billingPeriod: 'MONTHLY',
      feeAmount: 2400,
      currency: 'ETB',
      branchCoverageLabel: 'All Branches',
      allowedBranchNames: branches,
      description: 'Unlimited gym access across Bole Main Branch and Kazanchis Branch for 1 month.',
    },
    {
      id: 'plan-all-yearly',
      name: 'All-Branch Yearly',
      billingPeriod: 'YEARLY',
      feeAmount: 24000,
      currency: 'ETB',
      branchCoverageLabel: 'All Branches',
      allowedBranchNames: branches,
      description: 'Full-year all-branch membership with 2 months effectively saved.',
    },
    {
      id: 'plan-single-monthly',
      name: 'Bole Main Monthly',
      billingPeriod: 'MONTHLY',
      feeAmount: 1900,
      currency: 'ETB',
      branchCoverageLabel: 'Bole Main Branch',
      allowedBranchNames: ['Bole Main Branch'],
      description: 'Single-branch access for Bole Main Branch for 1 month.',
    },
  ];

  return {
    records: [activeRecord, expiredSampleRecord],
    branches,
    plans,
    receiptCounter: 1042,
  };
}

export function getMockGymMembershipContext(options?: {
  memberId?: string;
  memberName?: string;
  memberAvatarUrl?: string | null;
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): MockGymMembershipContext {
  const memberId = options?.memberId ?? 'demo-user-member';
  const memberName = options?.memberName ?? 'Mekdes Member';
  const gymId = options?.gymId ?? 'mock-gym-a';
  const gymName = options?.gymName ?? 'Sample Gym A';
  const key = `${memberId}:${gymId}`;

  let existing = mockStore.get(key);
  if (!existing) {
    existing = seedGymContext({
      memberId,
      memberName,
      memberAvatarUrl: options?.memberAvatarUrl,
      gymId,
      gymName,
      referenceDate: options?.referenceDate,
    });
    mockStore.set(key, existing);
  }
  return existing;
}

export function resetMockMembershipStore(): void {
  mockStore.clear();
}
