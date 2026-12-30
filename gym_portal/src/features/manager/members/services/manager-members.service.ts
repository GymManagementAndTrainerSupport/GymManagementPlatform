import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { canCancelMembership, validateCancellationReason } from '../lib/manager-members-rules';
import {
  createMockManagerMembersData,
  recordMockMembershipCancellation,
} from '../mocks/manager-members.mock';
import type {
  CancelManagerMembershipInput,
  CancelManagerMembershipResult,
  ManagerMembersData,
} from '../types/manager-members.types';

// Manager Members data-access layer.
// Replace the mock branches below with authenticated backend requests scoped to the
// manager's active gym once backend member oversight & cancellation APIs are available.

export class ManagerMembersUnavailableError extends Error {
  constructor(message = 'Manager members view is not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerMembersUnavailableError';
  }
}

export async function getManagerMembers(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerMembersData> {
  if (!isMockDataEnabled()) {
    throw new ManagerMembersUnavailableError();
  }

  return createMockManagerMembersData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: context.referenceDate ?? new Date(),
  });
}

export async function cancelManagerMembership(
  context: {
    gymId?: string;
    gymName?: string;
    actorName?: string;
    referenceDate?: Date;
  },
  input: CancelManagerMembershipInput
): Promise<CancelManagerMembershipResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerMembersUnavailableError(
      'Membership cancellation is not connected to a live backend API yet.'
    );
  }

  const fieldError = validateCancellationReason(input.reason);
  if (fieldError) {
    return { ok: false, message: fieldError, fieldError };
  }

  const now = context.referenceDate ?? new Date();
  const data = createMockManagerMembersData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });

  const existing = data.members.find(
    (member) => member.id === input.memberId && member.gymId === data.gym.id
  );
  if (!existing) {
    return { ok: false, message: 'Member not found in your authorized gym scope.' };
  }

  if (!canCancelMembership(existing.membershipStatus)) {
    return {
      ok: false,
      message: 'Only active, expiring soon, or pending memberships can be cancelled.',
    };
  }

  const cancellation = {
    cancelledAt: now.toISOString(),
    reason: input.reason.trim(),
    cancelledByName: context.actorName?.trim() || 'Manager',
  };

  recordMockMembershipCancellation(data.gym.id, existing.id, cancellation);

  const updatedData = createMockManagerMembersData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });
  const updatedMember = updatedData.members.find((member) => member.id === existing.id);
  if (!updatedMember) {
    return { ok: false, message: 'Unable to reload member after cancellation.' };
  }

  return {
    ok: true,
    member: updatedMember,
    source: 'mock',
  };
}
