import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getMockGymMembershipContext } from '../mocks/membership.mock';
import {
  calculatePeriodEndDate,
  evaluateRenewalEligibility,
  MembershipUnavailableError,
  toMembershipDetails,
} from './membership.service';
import type {
  RenewalTransactionResult,
  SimulatedRenewalOutcome,
} from '../types/membership.types';

// Simulated Membership Renewal service (development demonstration only).
//
// TODO(api): Replace with backend-verified Chapa renewal flow (FR-PAY-01..06, FR-MEM-09):
//   - POST /memberships/:id/renew  (starts Chapa checkout with Idempotency-Key)
//   - GET  /payments/:reference/status

const seenIdempotencyResults = new Map<string, RenewalTransactionResult>();

export async function simulateMembershipRenewal(
  context: {
    memberId: string;
    memberName: string;
    memberAvatarUrl?: string | null;
    gymId: string;
    gymName: string;
  },
  input: {
    membershipId: string;
    planId: string;
    outcome: SimulatedRenewalOutcome;
    idempotencyKey?: string;
  },
  referenceDate: Date = new Date()
): Promise<RenewalTransactionResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipUnavailableError(
      'Simulated membership renewal is disabled when live backend mode is required.'
    );
  }

  const idemKey = input.idempotencyKey?.trim();
  if (idemKey) {
    const cached = seenIdempotencyResults.get(`${context.memberId}:${idemKey}`);
    if (cached) return cached;
  }

  const gymCtx = getMockGymMembershipContext({
    memberId: context.memberId,
    memberName: context.memberName,
    memberAvatarUrl: context.memberAvatarUrl,
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate,
  });

  const record = gymCtx.records.find(
    (entry) =>
      entry.id === input.membershipId &&
      entry.memberId === context.memberId &&
      entry.gymId === context.gymId
  );
  const plan = gymCtx.plans.find((entry) => entry.id === input.planId);

  if (!record || !plan) {
    return {
      ok: false,
      outcome: 'FAILED',
      reference: `SIM-REF-${Date.now()}`,
      receiptNumber: null,
      amount: 0,
      currency: 'ETB',
      planName: plan?.name ?? 'Unknown Plan',
      message: 'Selected membership or renewal plan could not be found.',
      processedAt: referenceDate.toISOString(),
      isSimulated: true,
    };
  }

  const details = toMembershipDetails(record, referenceDate);
  const eligibility = evaluateRenewalEligibility(details, referenceDate);

  if (!eligibility || !eligibility.eligible) {
    return {
      ok: false,
      outcome: 'FAILED',
      reference: `SIM-REF-${Date.now()}`,
      receiptNumber: null,
      amount: plan.feeAmount,
      currency: plan.currency,
      planName: plan.name,
      message: eligibility?.reason ?? 'This membership is not currently eligible for renewal.',
      processedAt: referenceDate.toISOString(),
      isSimulated: true,
    };
  }

  const reference = `SIM-CHAPA-${Math.floor(100000 + Math.random() * 900000)}`;

  if (input.outcome === 'CANCELLED') {
    return {
      ok: false,
      outcome: 'CANCELLED',
      reference,
      receiptNumber: null,
      amount: plan.feeAmount,
      currency: plan.currency,
      planName: plan.name,
      message: 'Simulated renewal checkout was cancelled. No changes were made to your membership.',
      processedAt: referenceDate.toISOString(),
      isSimulated: true,
    };
  }

  if (input.outcome === 'FAILED') {
    return {
      ok: false,
      outcome: 'FAILED',
      reference,
      receiptNumber: null,
      amount: plan.feeAmount,
      currency: plan.currency,
      planName: plan.name,
      message:
        'Simulated payment failed (no funds charged). Review your details and try again.',
      processedAt: referenceDate.toISOString(),
      isSimulated: true,
    };
  }

  // Confirmed simulated payment -> update mock membership record according to SRS FR-MEM-09 & FR-PAY-03.
  const nextStartIso = eligibility.suggestedStartDate;
  const nextEndIso = calculatePeriodEndDate(nextStartIso, plan.billingPeriod);
  gymCtx.receiptCounter += 1;
  const receiptNumber = `SGA-RCP-${gymCtx.receiptCounter}`;

  record.planId = plan.id;
  record.planName = plan.name;
  record.billingPeriod = plan.billingPeriod;
  record.feeAmount = plan.feeAmount;
  record.currency = plan.currency;
  record.branchCoverageLabel = plan.branchCoverageLabel;
  record.allowedBranchNames = plan.allowedBranchNames;
  record.startedAt = nextStartIso;
  record.expiresAt = nextEndIso;
  record.status = 'ACTIVE';
  record.latestPaymentStatus = 'PAID';
  record.latestReceiptNumber = receiptNumber;

  const updatedMembership = toMembershipDetails(record, referenceDate);

  const result: RenewalTransactionResult = {
    ok: true,
    outcome: 'PAID',
    reference,
    receiptNumber,
    amount: plan.feeAmount,
    currency: plan.currency,
    planName: plan.name,
    message: `Simulated renewal payment confirmed. ${plan.name} extended through ${updatedMembership.expiresAt.slice(0, 10)}.`,
    processedAt: referenceDate.toISOString(),
    isSimulated: true,
    updatedMembership,
  };

  if (idemKey) {
    seenIdempotencyResults.set(`${context.memberId}:${idemKey}`, result);
  }

  return result;
}
