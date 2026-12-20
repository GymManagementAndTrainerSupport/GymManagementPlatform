// ⚠️ DEVELOPMENT SAMPLE DATA — fictional members, used only through the members service when mock
// data is enabled (shared/lib/mock-data.ts). Built on the dashboard's assigned members so both pages
// show the same people and counts. A few records belong to another trainer or gym on purpose: the
// service must leave them out (assigned members only, FR-TRN-03).
import { createMockTrainerDashboardDataset } from '../../dashboard/mocks/trainer-dashboard.mock';
import type { TrainerMemberListItem, TrainerMembersDataset } from '../types/trainer-members.types';

const EXPIRING_DAYS = 7;

/** Profile details the dashboard records don't carry: member code, goal, assignment date. */
const PROFILE: Record<string, { code: string; goal: string | null; assignedDaysAgo: number }> = {
  'mem-101': { code: 'SGA-4821', goal: 'Build strength', assignedDaysAgo: 180 },
  'mem-102': { code: 'SGA-1937', goal: 'Gain muscle', assignedDaysAgo: 95 },
  'mem-103': { code: 'SGA-6604', goal: 'Improve endurance', assignedDaysAgo: 60 },
  'mem-104': { code: 'SGA-2215', goal: null, assignedDaysAgo: 12 },
  'mem-105': { code: 'SGA-7742', goal: 'Mobility & recovery', assignedDaysAgo: 41 },
  'mem-106': { code: 'SGA-3058', goal: 'Build strength', assignedDaysAgo: 220 },
  'mem-107': { code: 'SGA-9180', goal: 'Lose weight', assignedDaysAgo: 5 },
  'mem-108': { code: 'SGA-5473', goal: 'Improve posture', assignedDaysAgo: 30 },
};

const isoDaysAgo = (now: Date, days: number) =>
  new Date(now.getTime() - days * 86_400_000).toISOString();

export function createMockTrainerMembersDataset(
  options: { trainerId?: string; gymId?: string; referenceDate?: Date } = {}
): TrainerMembersDataset {
  const now = options.referenceDate ?? new Date();
  const base = createMockTrainerDashboardDataset({
    trainerId: options.trainerId,
    gymId: options.gymId,
    referenceDate: now,
  });

  const assigned: TrainerMemberListItem[] = base.assignedMembers.map((member) => {
    const profile = PROFILE[member.id];
    return {
      id: member.id,
      trainerId: member.trainerId,
      gymId: member.gymId,
      fullName: member.fullName,
      initials: member.initials,
      avatarUrl: member.avatarUrl,
      memberCode: profile?.code ?? 'SGA-0000',
      branchName: member.branchName,
      fitnessGoal: profile?.goal ?? null,
      assignedAt: isoDaysAgo(now, profile?.assignedDaysAgo ?? 30),
      lastCheckInAt: member.lastCheckInAt,
      daysSinceLastCheckIn: member.lastCheckInAt ? member.daysSinceLastCheckIn : null,
      membershipStatus:
        member.daysUntilExpiry <= 0
          ? 'EXPIRED'
          : member.daysUntilExpiry <= EXPIRING_DAYS
            ? 'EXPIRING_SOON'
            : 'ACTIVE',
      membershipEndsAt: member.membershipExpiresAt,
      daysUntilExpiry: member.daysUntilExpiry,
    };
  });

  // Not this trainer's: another trainer at the same gym, and a member of another gym.
  const other = (id: string, fullName: string, trainerId: string, gymId: string) => ({
    ...assigned[0],
    id,
    fullName,
    initials: fullName
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    memberCode: 'SGA-0001',
    trainerId,
    gymId,
  });

  return {
    trainer: { id: base.trainer.id, gymId: base.trainer.gymId },
    members: [
      ...assigned,
      other(
        'mem-901',
        'Sample Other Trainer Client',
        'demo-user-other-trainer',
        base.trainer.gymId
      ),
      other('mem-902', 'Sample Other Gym Member', base.trainer.id, 'mock-gym-b'),
    ],
  };
}
