import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import type { ManagerMemberRecord } from '../types/manager-members.types';

export const CANCELLATION_REASON_MIN_LENGTH = 5;
export const CANCELLATION_REASON_MAX_LENGTH = 300;

const CANCELLABLE_STATUSES = new Set<SharedMembershipStatus>([
  'ACTIVE',
  'EXPIRING_SOON',
  'PENDING',
]);

export function canCancelMembership(status: SharedMembershipStatus): boolean {
  return CANCELLABLE_STATUSES.has(status);
}

export function validateCancellationReason(rawReason: string): string | null {
  const trimmed = rawReason.trim();
  if (!trimmed) {
    return 'Please provide a reason for cancelling this membership.';
  }
  if (trimmed.length < CANCELLATION_REASON_MIN_LENGTH) {
    return `Cancellation reason must be at least ${CANCELLATION_REASON_MIN_LENGTH} characters.`;
  }
  if (trimmed.length > CANCELLATION_REASON_MAX_LENGTH) {
    return `Cancellation reason must be ${CANCELLATION_REASON_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function resolveInitialStatusFilter(rawTab?: string): 'all' | SharedMembershipStatus {
  if (rawTab === 'memberships') return 'ACTIVE';
  if (rawTab === 'cancellations') return 'CANCELLED';
  if (rawTab === 'expiring') return 'EXPIRING_SOON';
  if (rawTab === 'expired') return 'EXPIRED';
  if (rawTab === 'pending') return 'PENDING';
  return 'all';
}

export function isExpiringOrExpired(member: ManagerMemberRecord): boolean {
  return member.membershipStatus === 'EXPIRING_SOON' || member.membershipStatus === 'EXPIRED';
}
