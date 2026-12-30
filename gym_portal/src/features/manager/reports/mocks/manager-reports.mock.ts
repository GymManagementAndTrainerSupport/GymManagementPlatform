// Development mock dataset for Manager Reports covering 365 days across active gym branches.
// Deterministic generation keeps SSR, hydration, and unit tests reproducible.
import { getOrSeedMockBranches } from '@/features/manager/branches/mocks/manager-branches.mock';
import type {
  ManagerReportsDataset,
  ReportBranchInfo,
  ReportDailyRecord,
  ReportTrainerSnapshot,
} from '../types/manager-reports.types';

function isoDayOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(12, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString().slice(0, 10);
}

function deterministicWave(dayIndex: number, salt: number): number {
  const raw = Math.sin(dayIndex * 0.43 + salt) * 0.5 + 0.5;
  return raw;
}

interface BranchSeedProfile {
  startMembers: number;
  dailyGrowthBias: number;
  avgTicketEtb: number;
  chapaShare: number;
  checkInRatio: number;
  activeTrainers: number;
  assignedRatio: number;
  appointmentsPerDay: number;
  salt: number;
}

function profileForBranch(branchId: string, index: number): BranchSeedProfile {
  if (branchId === 'branch-a-bole') {
    return {
      startMembers: 225,
      dailyGrowthBias: 0.28,
      avgTicketEtb: 2550,
      chapaShare: 0.62,
      checkInRatio: 0.46,
      activeTrainers: 7,
      assignedRatio: 0.44,
      appointmentsPerDay: 9,
      salt: 1.2,
    };
  }
  if (branchId === 'branch-a-kazanchis') {
    return {
      startMembers: 145,
      dailyGrowthBias: 0.19,
      avgTicketEtb: 2200,
      chapaShare: 0.54,
      checkInRatio: 0.41,
      activeTrainers: 5,
      assignedRatio: 0.39,
      appointmentsPerDay: 6,
      salt: 3.1,
    };
  }
  return {
    startMembers: 120 + index * 25,
    dailyGrowthBias: 0.15,
    avgTicketEtb: 1950,
    chapaShare: 0.48,
    checkInRatio: 0.38,
    activeTrainers: 4,
    assignedRatio: 0.36,
    appointmentsPerDay: 5,
    salt: 2.3 + index,
  };
}

export function createMockManagerReportsDataset(options: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): ManagerReportsDataset {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const gymName = options.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A');
  const referenceDate = isoDayOffset(now, 0);

  const branches: ReportBranchInfo[] = getOrSeedMockBranches(gymId, now)
    .filter((branch) => branch.status === 'ACTIVE')
    .map((branch) => ({ id: branch.id, name: branch.name }));

  const dailyRecords: ReportDailyRecord[] = [];
  const trainerSnapshots: ReportTrainerSnapshot[] = [];

  const totalDays = 365;

  branches.forEach((branch, branchIndex) => {
    const profile = profileForBranch(branch.id, branchIndex);
    let currentMembers = profile.startMembers;

    for (let i = totalDays - 1; i >= 0; i--) {
      const date = isoDayOffset(now, -i);
      const dayOfWeek = new Date(`${date}T12:00:00Z`).getUTCDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isSunday = dayOfWeek === 0;
      const wave = deterministicWave(totalDays - i, profile.salt);

      // Gentle upward growth over the year with realistic registration/expiration variance.
      const newRegistrations = isSunday ? 0 : Math.floor(wave * 3.1 + profile.dailyGrowthBias * 2);
      const expiredMemberships =
        isSunday || (totalDays - i) % 3 !== 0 ? 0 : Math.floor(wave * 2 + 0.4);
      currentMembers = Math.max(
        profile.startMembers - 10,
        currentMembers + newRegistrations - expiredMemberships
      );

      // Revenue combines new sign-ups and periodic renewal waves.
      const renewalUnits =
        isSunday || (totalDays - i) % 2 !== 0
          ? 0
          : Math.round(currentMembers * 0.015 * (0.6 + wave));
      const paidUnits = newRegistrations + renewalUnits;
      const totalDayRevenue = Math.round(paidUnits * profile.avgTicketEtb);
      const chapaRevenue = Math.round(totalDayRevenue * profile.chapaShare);
      const cashRevenue = totalDayRevenue - chapaRevenue;

      // Sunday closed in our seeded Addis Ababa branches.
      const checkIns = isSunday
        ? 0
        : Math.round(
            currentMembers * profile.checkInRatio * (isWeekend ? 0.62 : 1) * (0.82 + wave * 0.36)
          );

      const appointments = isSunday
        ? 0
        : Math.max(
            1,
            Math.round(profile.appointmentsPerDay * (isWeekend ? 0.6 : 1) * (0.65 + wave * 0.7))
          );

      dailyRecords.push({
        date,
        branchId: branch.id,
        activeMembers: currentMembers,
        newRegistrations,
        expiredMemberships,
        cashRevenue,
        chapaRevenue,
        checkIns,
        appointments,
      });
    }

    trainerSnapshots.push({
      branchId: branch.id,
      activeTrainers: profile.activeTrainers,
      assignedMembers: Math.round(currentMembers * profile.assignedRatio),
    });
  });

  return {
    gym: { id: gymId, name: gymName },
    branches,
    dailyRecords,
    trainerSnapshots,
    referenceDate,
    source: 'mock',
  };
}
