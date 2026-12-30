// Development mock enrichment for Manager Members while backend APIs are not yet implemented.
// Reuses the shared Receptionist member roster so both portals stay consistent across gyms.
import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import type {
  DeskMemberRecord,
  DeskPlanOption,
} from '@/features/desk/members/types/desk-members.types';
import type {
  ManagerMemberRecord,
  ManagerMembershipCancellation,
  ManagerMembershipHistoryEntry,
  ManagerMembersData,
} from '../types/manager-members.types';

const cancellationOverlayStore: Map<string, ManagerMembershipCancellation> = ((
  globalThis as {
    __mockManagerMembershipCancellations?: Map<string, ManagerMembershipCancellation>;
  }
).__mockManagerMembershipCancellations ??= new Map());

export function recordMockMembershipCancellation(
  gymId: string,
  memberId: string,
  cancellation: ManagerMembershipCancellation
): void {
  cancellationOverlayStore.set(`${gymId}:${memberId}`, cancellation);
}

export function resetMockManagerMembersForTest(): void {
  cancellationOverlayStore.clear();
}

function isoDayOffset(baseDate: Date, offsetDays: number, hourUtc = 10): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(hourUtc, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function resolvePlanMeta(
  planName: string | null,
  planOptions: DeskPlanOption[]
): { period: 'monthly' | 'yearly'; price: number; currency: string } {
  const matched = planName
    ? planOptions.find((plan) => plan.name.toLowerCase() === planName.toLowerCase())
    : undefined;
  if (matched) {
    return { period: matched.period, price: matched.price, currency: matched.currency };
  }
  const isYearly =
    planName?.toLowerCase().includes('year') || planName?.toLowerCase().includes('annual');
  return {
    period: isYearly ? 'yearly' : 'monthly',
    price: isYearly ? 28000 : 2800,
    currency: 'ETB',
  };
}

function buildMembershipHistory(
  member: DeskMemberRecord,
  planOptions: DeskPlanOption[],
  now: Date,
  index: number,
  cancellation: ManagerMembershipCancellation | null
): ManagerMembershipHistoryEntry[] {
  const entries: ManagerMembershipHistoryEntry[] = [];
  const planMeta = resolvePlanMeta(member.membershipPlanName, planOptions);

  if (member.membershipPlanName && member.membershipStartsAt && member.membershipExpiresAt) {
    entries.push({
      id: `${member.id}-hist-current`,
      planName: member.membershipPlanName,
      branchName: member.branchName,
      period: planMeta.period,
      price: planMeta.price,
      currency: planMeta.currency,
      startsAt: member.membershipStartsAt,
      expiresAt: member.membershipExpiresAt,
      status: cancellation ? 'CANCELLED' : member.membershipStatus,
      cancelledAt: cancellation?.cancelledAt ?? null,
      cancellationReason: cancellation?.reason ?? null,
      cancelledByName: cancellation?.cancelledByName ?? null,
    });
  } else if (cancellation) {
    entries.push({
      id: `${member.id}-hist-cancelled`,
      planName: member.membershipPlanName ?? 'Standard Monthly',
      branchName: member.branchName,
      period: 'monthly',
      price: planMeta.price,
      currency: planMeta.currency,
      startsAt: isoDayOffset(now, -25),
      expiresAt: isoDayOffset(now, 5),
      status: 'CANCELLED',
      cancelledAt: cancellation.cancelledAt,
      cancellationReason: cancellation.reason,
      cancelledByName: cancellation.cancelledByName,
    });
  }

  // Add realistic prior period history for most members (snapshotted price per FR-MEM-17).
  const priorCount = index % 3 === 0 ? 2 : index % 2 === 0 ? 1 : 0;
  for (let p = 1; p <= priorCount; p += 1) {
    const startOffset = -45 * p - (member.membershipStatus === 'PENDING' ? 10 : 35);
    const endOffset = startOffset + 29;
    entries.push({
      id: `${member.id}-hist-prev-${p}`,
      planName: p === 1 ? 'Standard Monthly' : 'Starter Monthly',
      branchName: member.branchName,
      period: 'monthly',
      price: p === 1 ? 2500 : 2200,
      currency: 'ETB',
      startsAt: isoDayOffset(now, startOffset),
      expiresAt: isoDayOffset(now, endOffset),
      status: 'EXPIRED',
      cancelledAt: null,
      cancellationReason: null,
      cancelledByName: null,
    });
  }

  return entries;
}

export function createMockManagerMembersData(
  options: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): ManagerMembersData {
  const now = options.referenceDate ?? new Date();
  const base = createMockDeskMembersDataset({
    gymId: options.gymId,
    gymName: options.gymName,
    referenceDate: now,
  });

  const scopedMembers = base.members.filter((member) => member.gymId === base.gym.id);

  const members: ManagerMemberRecord[] = scopedMembers.map((member, index) => {
    const key = `${member.gymId}:${member.id}`;
    const overlay = cancellationOverlayStore.get(key) ?? null;

    const existingCancellation: ManagerMembershipCancellation | null =
      overlay ??
      (member.membershipStatus === 'CANCELLED'
        ? {
            cancelledAt: isoDayOffset(now, -6 - (index % 5), 14),
            reason: 'Member requested early cancellation due to relocation.',
            cancelledByName: 'Sara Manager',
          }
        : null);

    const effectiveStatus = overlay ? 'CANCELLED' : member.membershipStatus;
    const registeredOffset = -(95 + index * 24);
    const lastLoginOffset =
      member.accountStatus === 'PENDING_FIRST_LOGIN'
        ? null
        : member.accountStatus === 'DEACTIVATED'
          ? -(21 + (index % 10))
          : -(index % 7);
    const lastActivityOffset = member.accountStatus === 'ACTIVE' ? -(index % 5) : lastLoginOffset;

    return {
      ...member,
      membershipStatus: effectiveStatus,
      daysUntilExpiry: effectiveStatus === 'CANCELLED' ? null : member.daysUntilExpiry,
      registeredAt: isoDayOffset(now, registeredOffset, 9),
      lastLoginAt: lastLoginOffset !== null ? isoDayOffset(now, lastLoginOffset, 8) : null,
      lastActivityAt:
        lastActivityOffset !== null ? isoDayOffset(now, lastActivityOffset, 17) : null,
      trainingAssignment: member.assignedTrainerName
        ? {
            trainerName: member.assignedTrainerName,
            branchName: member.branchName,
            assignedAt: isoDayOffset(now, Math.min(-14, registeredOffset + 20), 11),
            status: effectiveStatus === 'CANCELLED' ? 'ENDED' : 'ACTIVE',
          }
        : null,
      membershipHistory: buildMembershipHistory(
        member,
        base.planOptions,
        now,
        index,
        existingCancellation
      ),
      cancellation: existingCancellation,
    };
  });

  return {
    gym: base.gym,
    members,
    branches: [...new Set(members.map((member) => member.branchName))].sort(),
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
