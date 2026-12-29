// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Check-in and Attendance endpoints are not yet implemented in gym_services.
// Consumed only via desk-check-in.service.ts.
import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import type {
  DeskCheckInDemoSample,
  DeskCheckInEligibleMember,
  DeskCheckInFeedItem,
} from '../types/desk-check-in.types';

const feedStore: Map<string, DeskCheckInFeedItem[]> = ((
  globalThis as { __mockDeskCheckInFeedStore?: Map<string, DeskCheckInFeedItem[]> }
).__mockDeskCheckInFeedStore ??= new Map());

function minutesAgo(referenceDate: Date, mins: number): string {
  return new Date(referenceDate.getTime() - mins * 60_000).toISOString();
}

export function getSeededCheckInFeed(
  gymId: string,
  referenceDate: Date = new Date()
): DeskCheckInFeedItem[] {
  const existing = feedStore.get(gymId);
  if (existing) return existing;

  const isSecondary = gymId === 'mock-gym-b';
  const seeded: DeskCheckInFeedItem[] = isSecondary
    ? [
        {
          id: 'ci-seed-b1',
          gymId,
          memberId: 'desk-mem-b1',
          memberName: 'Kebede Alemayehu',
          memberCode: 'SGB-3102',
          branchName: 'Piassa Branch',
          method: 'SELF_SERVICE_QR',
          checkedInAt: minutesAgo(referenceDate, 14),
        },
      ]
    : [
        {
          id: 'ci-seed-a1',
          gymId,
          memberId: 'desk-mem-5',
          memberName: 'Selamawit Girma',
          memberCode: 'SGA-7742',
          branchName: 'Bole Main Branch',
          method: 'SELF_SERVICE_QR',
          checkedInAt: minutesAgo(referenceDate, 4),
        },
        {
          id: 'ci-seed-a2',
          gymId,
          memberId: 'desk-mem-7',
          memberName: 'Liya Hailu',
          memberCode: 'SGA-9180',
          branchName: 'Bole Main Branch',
          method: 'MEMBER_QR_SCAN',
          checkedInAt: minutesAgo(referenceDate, 11),
        },
        {
          id: 'ci-seed-a3',
          gymId,
          memberId: 'desk-mem-3',
          memberName: 'Samuel Kebede',
          memberCode: 'SGA-6604',
          branchName: 'Kazanchis Branch',
          method: 'MEMBER_CODE',
          checkedInAt: minutesAgo(referenceDate, 19),
        },
        {
          id: 'ci-seed-a4',
          gymId,
          memberId: 'desk-mem-12',
          memberName: 'Natnael Fikre',
          memberCode: 'SGA-6312',
          branchName: 'Bole Main Branch',
          method: 'SELF_SERVICE_QR',
          checkedInAt: minutesAgo(referenceDate, 32),
        },
      ];

  feedStore.set(gymId, seeded);
  return seeded;
}

export function appendMockCheckInFeedItem(item: DeskCheckInFeedItem): void {
  const current = feedStore.get(item.gymId) ?? [];
  const clearedPreviousHighlight = current.map((entry) =>
    entry.isNewlyRecorded ? { ...entry, isNewlyRecorded: false } : entry
  );
  feedStore.set(item.gymId, [item, ...clearedPreviousHighlight].slice(0, 20));
}

export function resetMockDeskCheckInForTest(): void {
  feedStore.clear();
}

export function createMockCheckInMembers(options: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): {
  dataset: ReturnType<typeof createMockDeskMembersDataset>;
  members: DeskCheckInEligibleMember[];
  demoSamples: DeskCheckInDemoSample[];
} {
  const dataset = createMockDeskMembersDataset(options);
  const activeBranches = dataset.branchOptions.filter((branch) => branch.isActive);
  const allBranchNames = activeBranches.map((branch) => branch.name);

  const members: DeskCheckInEligibleMember[] = dataset.members
    .filter((member) => member.gymId === dataset.gym.id)
    .map((member) => {
      const matchedPlan = dataset.planOptions.find(
        (plan) => plan.name === member.membershipPlanName
      );
      const allowedBranchNames = matchedPlan
        ? matchedPlan.validAtAllBranches
          ? allBranchNames
          : activeBranches
              .filter((branch) => matchedPlan.branchIds.includes(branch.id))
              .map((branch) => branch.name)
        : [];
      const branchCoverageLabel = matchedPlan?.validAtAllBranches
        ? 'All branches'
        : (allowedBranchNames[0] ?? member.branchName);

      return {
        id: member.id,
        gymId: member.gymId,
        memberCode: member.memberCode,
        fullName: member.fullName,
        accountStatus: member.accountStatus,
        membershipId: member.membershipPlanName ? `ms-${member.id}` : null,
        membershipPlanName: member.membershipPlanName,
        membershipStatus: member.membershipStatus,
        membershipStartsAt: member.membershipStartsAt,
        membershipExpiresAt: member.membershipExpiresAt,
        branchCoverageLabel,
        allowedBranchNames,
      };
    });

  const demoSamples: DeskCheckInDemoSample[] =
    dataset.gym.id === 'mock-gym-b'
      ? [{ id: 'sample-b1', label: 'Kebede (Active)', memberCode: 'SGB-3102', note: 'Piassa' }]
      : [
          {
            id: 'sample-active',
            label: 'Dawit (Active)',
            memberCode: 'SGA-1937',
            note: 'All branches',
          },
          {
            id: 'sample-kazanchis',
            label: 'Samuel (Kazanchis)',
            memberCode: 'SGA-6604',
            note: 'Kazanchis only',
          },
          {
            id: 'sample-expired',
            label: 'Biniyam (Expired)',
            memberCode: 'SGA-3058',
            note: 'Expired plan',
          },
          {
            id: 'sample-pending',
            label: 'Hanna (Pending)',
            memberCode: 'SGA-2215',
            note: 'Payment pending',
          },
        ];

  return { dataset, members, demoSamples };
}
