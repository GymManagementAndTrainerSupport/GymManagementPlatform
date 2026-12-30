import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canCancelMembership,
  resolveInitialStatusFilter,
  validateCancellationReason,
} from '../lib/manager-members-rules';
import { resetMockManagerMembersForTest } from '../mocks/manager-members.mock';
import {
  ManagerMembersUnavailableError,
  cancelManagerMembership,
  getManagerMembers,
} from '../services/manager-members.service';

const fixedNow = new Date('2026-12-30T12:00:00.000Z');

describe('manager members rules and service', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockManagerMembersForTest();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockManagerMembersForTest();
  });

  it('maps initial tab values to expected status filters', () => {
    expect(resolveInitialStatusFilter('directory')).toBe('all');
    expect(resolveInitialStatusFilter('memberships')).toBe('ACTIVE');
    expect(resolveInitialStatusFilter('cancellations')).toBe('CANCELLED');
    expect(resolveInitialStatusFilter('expiring')).toBe('EXPIRING_SOON');
    expect(resolveInitialStatusFilter('expired')).toBe('EXPIRED');
    expect(resolveInitialStatusFilter('pending')).toBe('PENDING');
    expect(resolveInitialStatusFilter(undefined)).toBe('all');
  });

  it('validates cancellable statuses and required cancellation reason', () => {
    expect(canCancelMembership('ACTIVE')).toBe(true);
    expect(canCancelMembership('EXPIRING_SOON')).toBe(true);
    expect(canCancelMembership('PENDING')).toBe(true);
    expect(canCancelMembership('EXPIRED')).toBe(false);
    expect(canCancelMembership('CANCELLED')).toBe(false);

    expect(validateCancellationReason('')).not.toBeNull();
    expect(validateCancellationReason('No')).not.toBeNull();
    expect(validateCancellationReason('a'.repeat(301))).not.toBeNull();
    expect(validateCancellationReason('Member relocated out of the city.')).toBeNull();
  });

  it('loads gym-scoped members enriched with registration, history, and branch options', async () => {
    const data = await getManagerMembers({
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      referenceDate: fixedNow,
    });

    expect(data.source).toBe('mock');
    expect(data.gym.id).toBe('mock-gym-a');
    expect(data.members.length).toBeGreaterThan(0);
    expect(data.members.every((member) => member.gymId === 'mock-gym-a')).toBe(true);
    expect(data.branches.length).toBeGreaterThan(0);
    expect(data.members.every((member) => Boolean(member.registeredAt))).toBe(true);
    expect(data.members.some((member) => member.membershipHistory.length >= 2)).toBe(true);
  });

  it('cancels an eligible membership without deactivating the member account', async () => {
    const before = await getManagerMembers({
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      referenceDate: fixedNow,
    });
    const target = before.members.find((member) => member.membershipStatus === 'ACTIVE');
    expect(target).toBeDefined();

    const originalAccountStatus = target!.accountStatus;

    const result = await cancelManagerMembership(
      {
        gymId: 'mock-gym-a',
        gymName: 'Sample Gym A',
        actorName: 'Sara Manager',
        referenceDate: fixedNow,
      },
      {
        memberId: target!.id,
        reason: 'Member requested early cancellation due to travel.',
      }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.member.membershipStatus).toBe('CANCELLED');
    expect(result.member.accountStatus).toBe(originalAccountStatus);
    expect(result.member.cancellation?.reason).toBe(
      'Member requested early cancellation due to travel.'
    );
    expect(result.member.cancellation?.cancelledByName).toBe('Sara Manager');
    expect(result.member.membershipHistory[0]?.status).toBe('CANCELLED');
    if (result.member.trainingAssignment) {
      expect(result.member.trainingAssignment.status).toBe('ENDED');
    }

    // Re-cancelling the same membership must be rejected.
    const retry = await cancelManagerMembership(
      { gymId: 'mock-gym-a', actorName: 'Sara Manager', referenceDate: fixedNow },
      { memberId: target!.id, reason: 'Duplicate cancel attempt' }
    );
    expect(retry.ok).toBe(false);
  });

  it('blocks cancelling expired memberships, cross-gym members, and invalid reasons', async () => {
    const data = await getManagerMembers({
      gymId: 'mock-gym-a',
      referenceDate: fixedNow,
    });
    const expired = data.members.find((member) => member.membershipStatus === 'EXPIRED');
    expect(expired).toBeDefined();

    const expiredResult = await cancelManagerMembership(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { memberId: expired!.id, reason: 'Trying to cancel expired plan' }
    );
    expect(expiredResult.ok).toBe(false);

    const crossGymResult = await cancelManagerMembership(
      { gymId: 'mock-gym-b', referenceDate: fixedNow },
      { memberId: expired!.id, reason: 'Cross-gym cancellation attempt' }
    );
    expect(crossGymResult.ok).toBe(false);

    const badReason = await cancelManagerMembership(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { memberId: expired!.id, reason: 'no' }
    );
    expect(badReason.ok).toBe(false);
    if (!badReason.ok) expect(badReason.fieldError).toBeDefined();
  });

  it('throws ManagerMembersUnavailableError when mock data mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getManagerMembers({ referenceDate: fixedNow })).rejects.toThrow(
      ManagerMembersUnavailableError
    );
  });
});
