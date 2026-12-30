import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMockDeskMembersForTest } from '@/features/desk/members/mocks/desk-members.mock';
import { getDeskMembers } from '@/features/desk/members/services/desk-members.service';
import { isLockerRentalExpired, isReservationExpired } from '../lib/desk-lockers-rules';
import { resetMockDeskLockersForTest } from '../mocks/desk-lockers.mock';
import {
  DeskLockersUnavailableError,
  addDeskLocker,
  assignDeskLocker,
  changeDeskLocker,
  completeReservedLocker,
  getDeskLockersData,
  releaseDeskLocker,
  renewDeskLocker,
  updateDeskLocker,
} from '../services/desk-lockers.service';

const fixedNow = new Date('2026-12-30T10:00:00.000Z');
const TODAY = '2026-12-30';

describe('receptionist lockers service, independent expiry rules, payments, and wall operations', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskMembersForTest();
    resetMockDeskLockersForTest();
  });

  afterEach(() => {
    resetMockDeskMembersForTest();
    resetMockDeskLockersForTest();
    vi.unstubAllEnvs();
  });

  it('scopes lockers strictly to active gym and branch, and throws when mock mode is disabled', async () => {
    const gymA = await getDeskLockersData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const gymB = await getDeskLockersData({ gymId: 'mock-gym-b', referenceDate: fixedNow });

    expect(gymA.branch.name).toBe('Bole Main Branch');
    expect(gymA.lockers).toHaveLength(24);
    expect(gymB.branch.name).toBe('Piassa Branch');
    expect(gymB.lockers).toHaveLength(12);

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskLockersData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskLockersUnavailableError);
  });

  it('enforces independent gym membership vs locker rental expiry rules (Section 7)', async () => {
    const data = await getDeskLockersData({ gymId: 'mock-gym-a', referenceDate: fixedNow });

    // L-102: Member gym membership EXPIRED, locker rental ACTIVE -> must remain Occupied!
    const gymExpiredLockerActive = data.lockers.find((l) => l.lockerNumber === 'L-102')!;
    expect(gymExpiredLockerActive.status).toBe('OCCUPIED');
    expect(gymExpiredLockerActive.currentAssignment?.memberGymMembershipStatus).toBe('EXPIRED');
    expect(isLockerRentalExpired(gymExpiredLockerActive.currentAssignment, TODAY)).toBe(false);

    // Active locker rental requires an authorized early-release reason before release
    const blockedRelease = await releaseDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { lockerId: gymExpiredLockerActive.id }
    );
    expect(blockedRelease.ok).toBe(false);

    // L-105: Member gym membership ACTIVE, locker rental EXPIRED -> flagged expired & releasable without reason
    const gymActiveLockerExpired = data.lockers.find((l) => l.lockerNumber === 'L-105')!;
    expect(gymActiveLockerExpired.status).toBe('OCCUPIED');
    expect(gymActiveLockerExpired.currentAssignment?.memberGymMembershipStatus).toBe('ACTIVE');
    expect(isLockerRentalExpired(gymActiveLockerExpired.currentAssignment, TODAY)).toBe(true);

    const released = await releaseDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { lockerId: gymActiveLockerExpired.id }
    );
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    expect(released.locker.status).toBe('AVAILABLE');
    expect(released.assignmentHistory.some((a) => a.status === 'RELEASED')).toBe(true);
  });

  it('validates active membership, cash password, and Chapa pending/confirmed/failed assignment flows', async () => {
    const data = await getDeskLockersData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const available = data.lockers.find((l) => l.status === 'AVAILABLE')!;

    // Expired gym member cannot receive a new locker assignment
    const ineligible = await assignDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        lockerId: available.id,
        memberId: 'desk-mem-11', // EXPIRED
        planId: 'lkr-plan-monthly',
        paymentMethod: 'CASH',
        receptionistPassword: 'password123',
      }
    );
    expect(ineligible.ok).toBe(false);

    // Chapa FAILED leaves locker Available
    const failedChapa = await assignDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        lockerId: available.id,
        memberId: 'desk-mem-2',
        planId: 'lkr-plan-monthly',
        paymentMethod: 'CHAPA',
        chapaOutcome: 'FAILED',
      }
    );
    expect(failedChapa.ok).toBe(false);

    // Chapa PENDING creates Reserved locker with expiry; confirming Cash requires valid password then Occupies
    const reservedRes = await assignDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        lockerId: available.id,
        memberId: 'desk-mem-2',
        planId: 'lkr-plan-monthly',
        paymentMethod: 'CHAPA',
        chapaOutcome: 'PENDING',
      }
    );
    expect(reservedRes.ok).toBe(true);
    if (!reservedRes.ok) return;
    expect(reservedRes.locker.status).toBe('RESERVED');
    expect(isReservationExpired(reservedRes.locker.currentReservation, fixedNow)).toBe(false);

    const wrongPwd = await completeReservedLocker(
      {
        gymId: 'mock-gym-a',
        referenceDate: fixedNow,
      },
      {
        lockerId: available.id,
        action: 'CONFIRM_PAID',
        paymentMethod: 'CASH',
        receptionistPassword: 'wrong',
        verifyReceptionistPassword: async (p) => p === 'correct-pass',
      }
    );
    expect(wrongPwd.ok).toBe(false);

    const confirmed = await completeReservedLocker(
      {
        gymId: 'mock-gym-a',
        referenceDate: fixedNow,
      },
      {
        lockerId: available.id,
        action: 'CONFIRM_PAID',
        paymentMethod: 'CASH',
        receptionistPassword: 'correct-pass',
        verifyReceptionistPassword: async (p) => p === 'correct-pass',
      }
    );
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) return;
    expect(confirmed.locker.status).toBe('OCCUPIED');
    expect(confirmed.payment?.receiptNumber).toMatch(/^SGA-LKR-/);
  });

  it('supports changing lockers with upgrade difference & renewal without modifying gym membership', async () => {
    const data = await getDeskLockersData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const l101 = data.lockers.find((l) => l.lockerNumber === 'L-101')!; // STANDARD
    const largeAvail = data.lockers.find((l) => l.status === 'AVAILABLE' && l.size === 'LARGE')!;

    // Upgrade change Standard -> Large
    const changed = await changeDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        fromLockerId: l101.id,
        toLockerId: largeAvail.id,
        paymentMethod: 'CASH',
        receptionistPassword: 'pass',
        verifyReceptionistPassword: async () => true,
      }
    );
    expect(changed.ok).toBe(true);
    if (!changed.ok) return;
    expect(changed.locker.id).toBe(largeAvail.id);
    expect(changed.locker.status).toBe('OCCUPIED');
    expect(changed.lockers.find((l) => l.id === l101.id)?.status).toBe('AVAILABLE');
    expect(changed.assignmentHistory.some((a) => a.status === 'MOVED')).toBe(true);

    // Renew locker rental independently and verify gym membership expiry stays identical
    const membersBefore = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const memBefore = membersBefore.members.find((m) => m.id === 'desk-mem-1')!;
    const oldLockerExpiry = changed.locker.currentAssignment!.expiresAt;

    const renewed = await renewDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        lockerId: largeAvail.id,
        planId: 'lkr-plan-monthly',
        paymentMethod: 'CHAPA',
        chapaOutcome: 'PAID',
      }
    );
    expect(renewed.ok).toBe(true);
    if (!renewed.ok) return;
    expect(renewed.locker.currentAssignment!.expiresAt > oldLockerExpiry).toBe(true);

    const membersAfter = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const memAfter = membersAfter.members.find((m) => m.id === 'desk-mem-1')!;
    expect(memAfter.membershipExpiresAt).toBe(memBefore.membershipExpiresAt);
  });

  it('adds unique lockers, edits available setup, and blocks editing occupied lockers', async () => {
    const dup = await addDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { lockerNumber: 'l-101', section: 'Bay A', size: 'STANDARD' }
    );
    expect(dup.ok).toBe(false);

    const added = await addDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { lockerNumber: 'L-125', section: 'Bay C', size: 'LARGE' }
    );
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.locker.lockerNumber).toBe('L-125');

    const maint = await updateDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        lockerId: added.locker.id,
        lockerNumber: 'L-125',
        section: 'Bay C',
        size: 'LARGE',
        status: 'UNAVAILABLE',
        maintenanceNote: 'Fresh paint drying',
      }
    );
    expect(maint.ok).toBe(true);
    if (!maint.ok) return;
    expect(maint.locker.status).toBe('UNAVAILABLE');

    const occupied = added.lockers.find((l) => l.status === 'OCCUPIED')!;
    const blockedEdit = await updateDeskLocker(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        lockerId: occupied.id,
        lockerNumber: occupied.lockerNumber,
        section: occupied.section,
        size: occupied.size,
        status: 'AVAILABLE',
      }
    );
    expect(blockedEdit.ok).toBe(false);
  });
});
