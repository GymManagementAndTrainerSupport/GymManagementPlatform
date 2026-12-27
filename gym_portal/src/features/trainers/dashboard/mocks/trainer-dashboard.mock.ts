// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Trainer Dashboard endpoints are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via trainer-dashboard.service.ts.
import type {
  AssignedMemberRecord,
  MemberProgressHighlight,
  PendingPlanReview,
  TrainerAppointment,
  TrainerDashboardDataset,
  TrainerFollowUp,
} from '../types/trainer-dashboard.types';

function isoDayOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(12, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function initialsFromName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function createMockTrainerDashboardDataset(
  options: {
    trainerId?: string;
    trainerName?: string;
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): TrainerDashboardDataset {
  const now = options.referenceDate ?? new Date();
  const trainerId = options.trainerId ?? 'demo-user-trainer';
  const trainerName = options.trainerName ?? 'Yonas Trainer';
  const gymId = options.gymId ?? 'mock-gym-a';
  const gymName = options.gymName ?? 'Sample Gym A';

  const member = (
    id: string,
    fullName: string,
    branchName: string,
    activePlanTitle: string | null,
    daysUntilExpiry: number,
    daysSinceLastCheckIn: number,
    consecutiveMissedSessions: number
  ): AssignedMemberRecord => ({
    id,
    trainerId,
    gymId,
    fullName,
    initials: initialsFromName(fullName),
    avatarUrl: null,
    branchName,
    activePlanTitle,
    membershipStatus: daysUntilExpiry <= 7 ? 'EXPIRING_SOON' : 'ACTIVE',
    membershipExpiresAt: isoDayOffset(now, daysUntilExpiry),
    daysUntilExpiry,
    lastCheckInAt: isoDayOffset(now, -daysSinceLastCheckIn),
    daysSinceLastCheckIn,
    consecutiveMissedSessions,
  });

  // 8 members assigned exclusively to this trainer within the active gym.
  const assignedMembers: AssignedMemberRecord[] = [
    member(
      'mem-101',
      'Selamawit Bekele',
      'Bole Main Branch',
      'Upper/Lower Strength Split',
      24,
      1,
      0
    ),
    member('mem-102', 'Dawit Tesfaye', 'Bole Main Branch', 'Lean Hypertrophy 4-Day', 4, 2, 0),
    member('mem-103', 'Hanna Girma', 'Kazanchis Branch', 'Functional Conditioning', 19, 17, 1),
    member('mem-104', 'Biniyam Tadesse', 'Bole Main Branch', 'Full-Body Foundation', 35, 9, 3),
    member('mem-105', 'Ruth Alemayehu', 'Kazanchis Branch', 'Athletic Mobility & Core', 6, 15, 4),
    member('mem-106', 'Natnael Kebede', 'Bole Main Branch', '5x5 Compound Progression', 42, 3, 0),
    member(
      'mem-107',
      'LiyaSolomon Hailu',
      'Kazanchis Branch',
      'Endurance & Conditioning',
      18,
      2,
      0
    ),
    member('mem-108', 'Ermias Desta', 'Bole Main Branch', 'Posture & Back Strength', 29, 4, 1),
  ].map((entry) =>
    entry.id === 'mem-107'
      ? { ...entry, fullName: 'Liya Hailu', initials: initialsFromName('Liya Hailu') }
      : entry
  );

  const todaysAppointments: TrainerAppointment[] = [
    {
      id: 'apt-201',
      trainerId,
      gymId,
      memberId: 'mem-106',
      memberName: 'Natnael Kebede',
      memberInitials: 'NK',
      type: 'TRAINING_SESSION',
      branchName: 'Bole Main Branch',
      startTime: '07:30',
      endTime: '08:30',
      status: 'COMPLETED',
      note: 'Week 4 squat & overhead press progression check.',
    },
    {
      id: 'apt-202',
      trainerId,
      gymId,
      memberId: 'mem-101',
      memberName: 'Selamawit Bekele',
      memberInitials: 'SB',
      type: 'ASSESSMENT',
      branchName: 'Bole Main Branch',
      startTime: '10:30',
      endTime: '11:15',
      status: 'CONFIRMED',
      note: 'Monthly body composition and mobility assessment.',
    },
    {
      id: 'apt-203',
      trainerId,
      gymId,
      memberId: 'mem-102',
      memberName: 'Dawit Tesfaye',
      memberInitials: 'DT',
      type: 'TRAINING_SESSION',
      branchName: 'Bole Main Branch',
      startTime: '14:00',
      endTime: '15:00',
      status: 'CONFIRMED',
    },
    {
      id: 'apt-204',
      trainerId,
      gymId,
      memberId: 'mem-108',
      memberName: 'Ermias Desta',
      memberInitials: 'ED',
      type: 'CONSULTATION',
      branchName: 'Kazanchis Branch',
      startTime: '16:30',
      endTime: '17:00',
      status: 'PENDING_CONFIRMATION',
      note: 'Review travel week schedule adjustments.',
    },
    {
      id: 'apt-205',
      trainerId,
      gymId,
      memberId: 'mem-104',
      memberName: 'Biniyam Tadesse',
      memberInitials: 'BT',
      type: 'TRAINING_SESSION',
      branchName: 'Bole Main Branch',
      startTime: '09:00',
      endTime: '10:00',
      status: 'NO_SHOW',
    },
  ];

  // AI-generated drafts remain pending until explicitly reviewed and approved by the trainer (FR-AI-08, FR-AI-16).
  const pendingPlanReviews: PendingPlanReview[] = [
    {
      id: 'draft-301',
      trainerId,
      gymId,
      memberId: 'mem-104',
      memberName: 'Biniyam Tadesse',
      planTitle: 'Full-Body Foundation — Deload & Schedule Adjustment',
      changeSummary:
        'Adaptive recommendation after 3 consecutive missed sessions: reduce weekly volume by 20%.',
      sourceLabel: 'AI-Suggested Plan Change',
      createdAt: isoDayOffset(now, -1),
      status: 'PENDING_REVIEW',
    },
    {
      id: 'draft-302',
      trainerId,
      gymId,
      memberId: 'mem-107',
      memberName: 'Liya Hailu',
      planTitle: '8-Week Half-Marathon & Strength Hybrid',
      changeSummary:
        'New AI-generated draft workout plan tailored to 4 training days and knee comfort notes.',
      sourceLabel: 'AI-Generated Draft',
      createdAt: isoDayOffset(now, -2),
      status: 'PENDING_REVIEW',
    },
    {
      id: 'draft-303',
      trainerId,
      gymId,
      memberId: 'mem-101',
      memberName: 'Selamawit Bekele',
      planTitle: 'Upper/Lower Strength Split — Phase 2 Progression',
      changeSummary:
        'Adaptive recommendation to increase primary compound load following 4-week consistency.',
      sourceLabel: 'AI-Suggested Plan Change',
      createdAt: isoDayOffset(now, 0),
      status: 'NEEDS_REVISION',
    },
  ];

  const followUps: TrainerFollowUp[] = [
    {
      id: 'fup-401',
      trainerId,
      gymId,
      memberId: 'mem-105',
      memberName: 'Ruth Alemayehu',
      reason: 'Check in after 4 missed sessions and share renewal reminder.',
      dueDate: isoDayOffset(now, -2),
      status: 'OPEN',
      isOverdue: true,
    },
    {
      id: 'fup-402',
      trainerId,
      gymId,
      memberId: 'mem-103',
      memberName: 'Hanna Girma',
      reason: 'Reconnect after 17 days without branch check-in.',
      dueDate: isoDayOffset(now, -1),
      status: 'OPEN',
      isOverdue: true,
    },
    {
      id: 'fup-403',
      trainerId,
      gymId,
      memberId: 'mem-102',
      memberName: 'Dawit Tesfaye',
      reason: 'Confirm membership renewal plan before current term ends.',
      dueDate: isoDayOffset(now, 2),
      status: 'OPEN',
      isOverdue: false,
    },
    {
      id: 'fup-404',
      trainerId,
      gymId,
      memberId: 'mem-108',
      memberName: 'Ermias Desta',
      reason: 'Review posture warm-up mobility feedback after Friday session.',
      dueDate: isoDayOffset(now, 4),
      status: 'OPEN',
      isOverdue: false,
    },
  ];

  // Derived from assigned members' logged sessions and recorded measurements (FR-RPT-11).
  const memberHighlights: MemberProgressHighlight[] = [
    {
      memberId: 'mem-101',
      memberName: 'Selamawit Bekele',
      completedSessions: 14,
      scheduledSessions: 16,
      completionRatePercent: 88,
      measurementSummary: '-1.6 kg weight · -2.0 cm waist',
    },
    {
      memberId: 'mem-106',
      memberName: 'Natnael Kebede',
      completedSessions: 15,
      scheduledSessions: 16,
      completionRatePercent: 94,
      measurementSummary: '+1.2 kg weight · -0.8% body fat',
    },
    {
      memberId: 'mem-107',
      memberName: 'Liya Hailu',
      completedSessions: 11,
      scheduledSessions: 14,
      completionRatePercent: 79,
      measurementSummary: '-1.1% body fat',
    },
    {
      memberId: 'mem-104',
      memberName: 'Biniyam Tadesse',
      completedSessions: 6,
      scheduledSessions: 12,
      completionRatePercent: 50,
      measurementSummary: null,
    },
  ];

  const totalCompletedSessions = memberHighlights.reduce((sum, m) => sum + m.completedSessions, 0);
  const totalScheduledSessions = memberHighlights.reduce((sum, m) => sum + m.scheduledSessions, 0);
  const overallCompletionRatePercent =
    totalScheduledSessions > 0
      ? Math.round((totalCompletedSessions / totalScheduledSessions) * 100)
      : 0;

  return {
    trainer: {
      id: trainerId,
      fullName: trainerName,
      gymId,
      gymName,
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
    },
    assignedMembers,
    todaysAppointments,
    pendingPlanReviews,
    followUps,
    progressSummary: {
      periodLabel: 'Last 30 days',
      overallCompletionRatePercent,
      totalCompletedSessions,
      totalScheduledSessions,
      membersWithMeasurementsCount: memberHighlights.filter((m) => m.measurementSummary !== null)
        .length,
      memberHighlights,
    },
  };
}
