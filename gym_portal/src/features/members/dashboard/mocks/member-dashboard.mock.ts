// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Member Dashboard endpoints are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via member-dashboard.service.ts.
import type { MemberDashboardDataset } from '../types/member-dashboard.types';

function isoDayOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(12, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function dateOnlyOffset(baseDate: Date, offsetDays: number): string {
  return isoDayOffset(baseDate, offsetDays).slice(0, 10);
}

export function createMockMemberDashboardDataset(
  options: {
    memberId?: string;
    memberName?: string;
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): MemberDashboardDataset {
  const now = options.referenceDate ?? new Date();
  const memberId = options.memberId ?? 'demo-user-member';
  const memberName = options.memberName ?? 'Mekdes Member';
  const gymId = options.gymId ?? 'mock-gym-a';
  const gymName = options.gymName ?? 'Sample Gym A';
  const branchName = 'Bole Main Branch';

  return {
    member: {
      id: memberId,
      fullName: memberName,
      gymId,
      gymName,
      branchName,
      memberCode: 'SGA-4821',
    },
    membership: {
      id: 'memship-demo-1',
      memberId,
      gymId,
      planName: 'All-Branch Monthly',
      billingCycle: 'MONTHLY',
      branchCoverage: 'All Branches',
      status: 'ACTIVE',
      startsAt: isoDayOffset(now, -9),
      expiresAt: isoDayOffset(now, 21),
      latestPaymentStatus: 'PAID',
    },
    activeWorkoutPlan: {
      id: 'wplan-demo-1',
      memberId,
      gymId,
      planTitle: 'Lower & Core Strength 4-Day',
      trainerName: 'Yonas Trainer',
      focusLabel: 'Strength & Mobility',
      totalScheduledSessions: 12,
      completedSessions: 8,
      lastLoggedAt: isoDayOffset(now, -1),
    },
    upcomingAppointments: [
      {
        id: 'mapt-1',
        memberId,
        gymId,
        type: 'TRAINING_SESSION',
        title: 'Lower-Body Progression Check',
        trainerName: 'Yonas Trainer',
        branchName,
        scheduledDate: dateOnlyOffset(now, 1),
        startTime: '09:00',
        endTime: '10:00',
        status: 'CONFIRMED',
      },
      {
        id: 'mapt-2',
        memberId,
        gymId,
        type: 'ASSESSMENT',
        title: 'Monthly Body Composition Review',
        trainerName: 'Yonas Trainer',
        branchName,
        scheduledDate: dateOnlyOffset(now, 5),
        startTime: '14:30',
        endTime: '15:00',
        status: 'PENDING_CONFIRMATION',
      },
    ],
    recentProgress: {
      memberId,
      gymId,
      workoutsCompletedInPeriod: 8,
      workoutsScheduledInPeriod: 11,
      monthlyVisits: 11,
      monthlyVisitTarget: 14,
      latestWeightKg: 64.2,
      weightChangeKg: -1.3,
      measurementPeriodLabel: 'last 30 days',
      latestRecordedAt: isoDayOffset(now, -2),
    },
  };
}
