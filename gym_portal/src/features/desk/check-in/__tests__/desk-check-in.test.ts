import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMockDeskCheckInForTest } from '../mocks/desk-check-in.mock';
import {
  DeskCheckInUnavailableError,
  confirmMemberCodeCheckIn,
  createDemoMemberQrString,
  getDeskCheckInData,
  lookupMemberCodeForCheckIn,
  rotateBranchQrCredential,
  simulateSelfServiceBranchCheckIn,
  verifyMemberQrCheckIn,
} from '../services/desk-check-in.service';

const fixedNow = new Date('2026-12-29T10:00:00.000Z');

describe('receptionist check-in service and SRS validation sequence', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskCheckInForTest();
  });

  afterEach(() => {
    resetMockDeskCheckInForTest();
    vi.unstubAllEnvs();
  });

  it('scopes branches, QR credentials, and live feed strictly to the active gym', async () => {
    const gymA = await getDeskCheckInData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const gymB = await getDeskCheckInData({ gymId: 'mock-gym-b', referenceDate: fixedNow });

    expect(gymA.gym.id).toBe('mock-gym-a');
    expect(gymA.branches.map((b) => b.name)).toEqual(['Bole Main Branch', 'Kazanchis Branch']);
    expect(gymA.initialBranchQr.ttlSeconds).toBe(30);
    expect(gymA.feed.every((item) => item.gymId === 'mock-gym-a')).toBe(true);

    expect(gymB.gym.id).toBe('mock-gym-b');
    expect(gymB.branches.map((b) => b.name)).toEqual(['Piassa Branch']);
    expect(gymB.feed.every((item) => item.gymId === 'mock-gym-b')).toBe(true);
  });

  it('throws DeskCheckInUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskCheckInData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskCheckInUnavailableError);
  });

  it('requires preview before confirming member-code check-in (FR-ATT-04, FR-MEM-05) and rejects invalid/expired/pending accounts', async () => {
    const lookupValid = await lookupMemberCodeForCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      'sga1937'
    );
    expect(lookupValid.status).toBe('PENDING_CONFIRMATION');
    expect(lookupValid.outcome).toBe('AWAITING_CONFIRMATION');
    expect(lookupValid.memberName).toBe('Dawit Tesfaye');
    expect(lookupValid.memberCode).toBe('SGA-1937');
    expect(lookupValid.branchEligible).toBe(true);

    // Feed count must remain unchanged until confirmed
    const beforeConfirm = await getDeskCheckInData({
      gymId: 'mock-gym-a',
      referenceDate: fixedNow,
    });
    expect(beforeConfirm.feed).toHaveLength(4);

    const confirmed = await confirmMemberCodeCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      'sga1937'
    );
    expect(confirmed.evaluation.status).toBe('ACCEPTED');
    expect(confirmed.evaluation.feedEntry?.method).toBe('MEMBER_CODE');
    expect(confirmed.feed).toHaveLength(5);
    expect(confirmed.feed[0]?.memberCode).toBe('SGA-1937');
    expect(confirmed.feed[0]?.isNewlyRecorded).toBe(true);

    // Expired membership rejected
    const expired = await lookupMemberCodeForCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      'SGA-3058'
    );
    expect(expired.status).toBe('REJECTED');
    expect(expired.outcome).toBe('EXPIRED_MEMBERSHIP');
    expect(expired.branchEligible).toBe(false);

    // Pending membership rejected
    const pending = await lookupMemberCodeForCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      'SGA-2215'
    );
    expect(pending.status).toBe('REJECTED');
    expect(pending.outcome).toBe('INACTIVE_MEMBERSHIP');

    // Wrong branch rejected (Samuel has Kazanchis Monthly only)
    const wrongBranch = await lookupMemberCodeForCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      'SGA-6604'
    );
    expect(wrongBranch.status).toBe('REJECTED');
    expect(wrongBranch.outcome).toBe('BRANCH_INELIGIBLE');
  });

  it('validates rotating 60s Member QR scans immediately and rejects malformed or expired tokens (FR-ATT-05, FR-ATT-06)', async () => {
    const validQr = await createDemoMemberQrString(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { memberCode: 'SGA-1937' }
    );
    expect(validQr).not.toBeNull();

    const accepted = await verifyMemberQrCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      validQr!
    );
    expect(accepted.evaluation.status).toBe('ACCEPTED');
    expect(accepted.evaluation.method).toBe('MEMBER_QR_SCAN');
    expect(accepted.feed[0]?.memberCode).toBe('SGA-1937');

    // Expired 60s QR pass rejected
    const expiredTokenQr = await createDemoMemberQrString(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { memberCode: 'SGA-7742', expiredToken: true }
    );
    const expiredResult = await verifyMemberQrCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      expiredTokenQr!
    );
    expect(expiredResult.evaluation.status).toBe('REJECTED');
    expect(expiredResult.evaluation.outcome).toBe('EXPIRED_QR_TOKEN');

    // Malformed QR string rejected
    const invalidResult = await verifyMemberQrCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      'NOT-A-VALID-QR'
    );
    expect(invalidResult.evaluation.status).toBe('REJECTED');
    expect(invalidResult.evaluation.outcome).toBe('INVALID_QR');
  });

  it('enforces 60-second duplicate check-in guard across methods and validates 30s branch QR rotation (FR-ATT-01, FR-ATT-07)', async () => {
    const branchQr = await rotateBranchQrCredential({
      gymId: 'mock-gym-a',
      branchId: 'branch-a-bole',
      referenceDate: fixedNow,
    });

    // Self-service scan accepted at t = 0
    const first = await simulateSelfServiceBranchCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fixedNow },
      { branchQrString: branchQr.qrString, memberCode: 'SGA-4821' }
    );
    expect(first.evaluation.status).toBe('ACCEPTED');
    expect(first.feed).toHaveLength(5);

    // Duplicate check-in via Member QR Scan 25s later at the same branch must be rejected with no duplicate entry
    const twentyFiveSecondsLater = new Date(fixedNow.getTime() + 25_000);
    const memberQr = await createDemoMemberQrString(
      { gymId: 'mock-gym-a', referenceDate: twentyFiveSecondsLater },
      { memberCode: 'SGA-4821' }
    );
    const duplicate = await verifyMemberQrCheckIn(
      {
        gymId: 'mock-gym-a',
        branchId: 'branch-a-bole',
        referenceDate: twentyFiveSecondsLater,
      },
      memberQr!
    );
    expect(duplicate.evaluation.status).toBe('REJECTED');
    expect(duplicate.evaluation.outcome).toBe('DUPLICATE_WITHIN_60S');
    expect(duplicate.feed).toHaveLength(5);

    // Same member checking in at a different covered branch within 60s succeeds
    const differentBranch = await confirmMemberCodeCheckIn(
      {
        gymId: 'mock-gym-a',
        branchId: 'branch-a-kazanchis',
        referenceDate: twentyFiveSecondsLater,
      },
      'SGA-4821'
    );
    expect(differentBranch.evaluation.status).toBe('ACCEPTED');
    expect(differentBranch.feed).toHaveLength(6);

    // Expired branch QR (after 30s TTL) is rejected
    const fortySecondsLater = new Date(fixedNow.getTime() + 40_000);
    const expiredBranchScan = await simulateSelfServiceBranchCheckIn(
      { gymId: 'mock-gym-a', branchId: 'branch-a-bole', referenceDate: fortySecondsLater },
      { branchQrString: branchQr.qrString, memberCode: 'SGA-1937' }
    );
    expect(expiredBranchScan.evaluation.status).toBe('REJECTED');
    expect(expiredBranchScan.evaluation.outcome).toBe('EXPIRED_QR_TOKEN');
  });
});
