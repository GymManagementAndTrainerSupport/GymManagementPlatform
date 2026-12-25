import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  calculatePeriodEndDate,
  evaluateRenewalEligibility,
} from '../lib/renewal-rules';
import {
  getMockGymMembershipContext,
  type MockMembershipRecord,
} from '../mocks/membership.mock';
import { generateMemberQrCredential } from './member-qr.service';
import type {
  MemberMembershipDetails,
  MemberMembershipPageData,
  RenewalPlanOption,
} from '../types/membership.types';

export { calculatePeriodEndDate, evaluateRenewalEligibility };

// Member Membership data-access layer.
//
// TODO(api): gym_services does not yet expose member membership endpoints or OpenAPI contracts.
// Replace mock retrieval below with authenticated calls once Modules 4, 5 & 6 are ready:
//   - GET /memberships/me                  (FR-MEM-15: member's gyms & active/past memberships)
//   - GET /membership-plans?active=true    (FR-MEM-01/02: eligible renewal plans & branch fees)

const MS_PER_DAY = 86_400_000;

export class MembershipUnavailableError extends Error {
  constructor(message = 'Membership details could not be loaded.') {
    super(message);
    this.name = 'MembershipUnavailableError';
  }
}

export function computeDaysRemaining(expiresAtIso: string, referenceDate: Date): number {
  const expiresMs = Date.parse(expiresAtIso);
  if (Number.isNaN(expiresMs)) return 0;
  return Math.max(0, Math.ceil((expiresMs - referenceDate.getTime()) / MS_PER_DAY));
}

export function toMembershipDetails(
  record: MockMembershipRecord,
  referenceDate: Date = new Date()
): MemberMembershipDetails {
  const daysRemaining = computeDaysRemaining(record.expiresAt, referenceDate);
  const status =
    record.status === 'ACTIVE' && daysRemaining <= 7 ? 'EXPIRING_SOON' : record.status;

  return {
    ...record,
    status,
    daysRemaining,
  };
}

export async function getMemberMembershipPageData(
  context?: {
    memberId?: string;
    memberName?: string;
    memberAvatarUrl?: string | null;
    gymId?: string;
    gymName?: string;
  },
  referenceDate: Date = new Date()
): Promise<MemberMembershipPageData> {
  if (!isMockDataEnabled()) {
    throw new MembershipUnavailableError(
      'Membership service is not connected to a live backend API yet.'
    );
  }

  const gymCtx = getMockGymMembershipContext({
    memberId: context?.memberId,
    memberName: context?.memberName,
    memberAvatarUrl: context?.memberAvatarUrl,
    gymId: context?.gymId,
    gymName: context?.gymName,
    referenceDate,
  });

  const memberId = context?.memberId ?? 'demo-user-member';
  const gymId = context?.gymId ?? 'mock-gym-a';

  const rawRecord =
    gymCtx.records.find((r) => r.memberId === memberId && r.gymId === gymId) ?? null;
  const expiredSample =
    gymCtx.records.find((r) => r.status === 'EXPIRED' && r.gymId === gymId) ?? null;

  const membership = rawRecord ? toMembershipDetails(rawRecord, referenceDate) : null;
  const renewalOptions: RenewalPlanOption[] = gymCtx.plans.map((plan) => ({
    ...plan,
    isCurrentPlan: membership?.planId === plan.id,
  }));

  const qrCredential = membership ? generateMemberQrCredential(membership, referenceDate) : null;
  const expiredSampleQrString = expiredSample
    ? generateMemberQrCredential(toMembershipDetails(expiredSample, referenceDate), referenceDate)
        .qrString
    : null;

  return {
    generatedAt: referenceDate.toISOString(),
    source: 'mock',
    membership,
    gymBranches: gymCtx.branches,
    renewalOptions,
    renewalEligibility: evaluateRenewalEligibility(membership, referenceDate),
    qrCredential,
    expiredSampleQrString,
  };
}
