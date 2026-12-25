import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getMockGymMembershipContext,
  resetMockMembershipStore,
} from '../mocks/membership.mock';
import {
  generateMemberQrCredential,
  parseMemberQrString,
  verifyMemberQrPayload,
} from '../services/member-qr.service';
import { simulateMembershipRenewal } from '../services/membership-renewal.service';
import {
  getMemberMembershipPageData,
  MembershipUnavailableError,
} from '../services/membership.service';

const REF_DATE = new Date('2026-12-25T12:00:00Z');

beforeEach(() => {
  resetMockMembershipStore();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('member membership, QR verification, and simulated renewal services', () => {
  it('retrieves member details, eligible renewal options, and SRS FR-MEM-09 renewal dates', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getMemberMembershipPageData(
      { memberId: 'demo-user-member', gymId: 'mock-gym-a', gymName: 'Sample Gym A' },
      REF_DATE
    );

    expect(data.membership?.planName).toBe('All-Branch Monthly');
    expect(data.membership?.daysRemaining).toBe(21);
    expect(data.renewalEligibility?.eligible).toBe(true);
    expect(data.renewalEligibility?.suggestedStartDate.slice(0, 10)).toBe('2027-01-16');
    expect(data.qrCredential).not.toBeNull();
    expect(data.expiredSampleQrString).not.toBeNull();
  });

  it('evaluates QR payloads against mock membership records across active, expired, expired-token, invalid, and branch-mismatch outcomes', () => {
    const ctx = getMockGymMembershipContext({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      referenceDate: REF_DATE,
    });
    const activeRecord = ctx.records.find((r) => r.id === 'memship-demo-1')!;
    const expiredRecord = ctx.records.find((r) => r.status === 'EXPIRED')!;

    // 1. Active membership identification
    const activeCred = generateMemberQrCredential(activeRecord, REF_DATE);
    expect(parseMemberQrString(activeCred.qrString)?.memberCode).toBe(activeRecord.memberCode);
    const activeOutcome = verifyMemberQrPayload(
      activeCred.qrString,
      ctx.records,
      'Bole Main Branch',
      REF_DATE
    );
    expect(activeOutcome.ok).toBe(true);
    expect(activeOutcome.outcome).toBe('ACTIVE_SUCCESS');

    // 2. Expired membership identification
    const expiredCred = generateMemberQrCredential(expiredRecord, REF_DATE);
    const expiredOutcome = verifyMemberQrPayload(
      expiredCred.qrString,
      ctx.records,
      'Bole Main Branch',
      REF_DATE
    );
    expect(expiredOutcome.ok).toBe(false);
    expect(expiredOutcome.outcome).toBe('EXPIRED_MEMBERSHIP');

    // 3. Branch restriction check (single-branch plan scanned at another branch)
    activeRecord.allowedBranchNames = ['Bole Main Branch'];
    activeRecord.branchCoverageLabel = 'Bole Main Branch';
    const wrongBranch = verifyMemberQrPayload(
      activeCred.qrString,
      ctx.records,
      'Kazanchis Branch',
      REF_DATE
    );
    expect(wrongBranch.ok).toBe(false);
    expect(wrongBranch.outcome).toBe('WRONG_BRANCH');

    // 4. Expired rotating 60s QR token
    const staleOutcome = verifyMemberQrPayload(
      activeCred.qrString,
      ctx.records,
      'Bole Main Branch',
      new Date(REF_DATE.getTime() + 65_000)
    );
    expect(staleOutcome.ok).toBe(false);
    expect(staleOutcome.outcome).toBe('EXPIRED_QR_TOKEN');

    // 5. Malformed or unknown QR string
    const invalidOutcome = verifyMemberQrPayload(
      'UNKNOWN|FORMAT|TOKEN',
      ctx.records,
      'Bole Main Branch',
      REF_DATE
    );
    expect(invalidOutcome.ok).toBe(false);
    expect(invalidOutcome.outcome).toBe('INVALID_QR');
  });

  it('updates mock membership record only on simulated PAID renewal and preserves state on FAILED/CANCELLED', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const baseCtx = {
      memberId: 'demo-user-member',
      memberName: 'Mekdes Member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
    };
    const initial = await getMemberMembershipPageData(baseCtx, REF_DATE);
    const initialExpires = initial.membership!.expiresAt;

    const failed = await simulateMembershipRenewal(
      baseCtx,
      {
        membershipId: 'memship-demo-1',
        planId: 'plan-all-yearly',
        outcome: 'FAILED',
      },
      REF_DATE
    );
    expect(failed.ok).toBe(false);
    expect(failed.outcome).toBe('FAILED');
    expect((await getMemberMembershipPageData(baseCtx, REF_DATE)).membership?.expiresAt).toBe(
      initialExpires
    );

    const cancelled = await simulateMembershipRenewal(
      baseCtx,
      {
        membershipId: 'memship-demo-1',
        planId: 'plan-all-yearly',
        outcome: 'CANCELLED',
      },
      REF_DATE
    );
    expect(cancelled.ok).toBe(false);
    expect(cancelled.outcome).toBe('CANCELLED');

    const paid = await simulateMembershipRenewal(
      baseCtx,
      {
        membershipId: 'memship-demo-1',
        planId: 'plan-all-yearly',
        outcome: 'PAID',
        idempotencyKey: 'idem-1',
      },
      REF_DATE
    );
    expect(paid.ok).toBe(true);
    expect(paid.outcome).toBe('PAID');
    expect(paid.receiptNumber).toBe('SGA-RCP-1043');
    expect(paid.updatedMembership?.planName).toBe('All-Branch Yearly');
    expect(paid.updatedMembership?.expiresAt.slice(0, 10)).toBe('2028-01-15');

    // Idempotent replay returns exact same transaction without issuing another receipt
    const replay = await simulateMembershipRenewal(
      baseCtx,
      {
        membershipId: 'memship-demo-1',
        planId: 'plan-all-yearly',
        outcome: 'PAID',
        idempotencyKey: 'idem-1',
      },
      REF_DATE
    );
    expect(replay.receiptNumber).toBe('SGA-RCP-1043');
  });

  it('throws unavailable error when USE_MOCK_DATA is false', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberMembershipPageData()).rejects.toBeInstanceOf(MembershipUnavailableError);
  });
});
