import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { mockDraftStore } from '../../training-plans/mocks/ai-drafts.mock';
import { isAwaitingDecision } from '../../training-plans/types/ai-drafts.types';
import { createMockTrainerDashboardDataset } from '../mocks/trainer-dashboard.mock';
import type {
  AssignedMemberRecord,
  AttentionReason,
  AttentionThresholds,
  MemberRequiringAttention,
  TrainerAppointment,
  TrainerDashboardData,
  TrainerDashboardDataset,
} from '../types/trainer-dashboard.types';

// Trainer Dashboard data-access layer.
//
// TODO(api): gym_services does not yet expose trainer dashboard endpoints or an OpenAPI contract.
// When the backend implements Modules 7, 8, 10, 13 & 16, replace the `isMockDataEnabled()` branch
// below with authenticated `apiClient.get(...)` calls scoped to the active trainer & gym:
//   - GET /trainer/members                       (FR-TRN-03: assigned members only)
//   - GET /appointments?scope=trainer&date=today (FR-APT-07: trainer's daily schedule)
//   - GET /trainer/ai-drafts?status=pending      (FR-AI-08, FR-AI-16: AI drafts awaiting approval)
//   - GET /trainer/follow-ups?status=open        (FR-TRN-12: open follow-ups)
//   - GET /reports/trainer/follow-up-alerts      (FR-RPT-12: attention thresholds)
//   - GET /reports/trainer/workout-completion    (FR-RPT-11: workout completion & measurement deltas)

export const DEFAULT_ATTENTION_THRESHOLDS: AttentionThresholds = {
  inactivityDays: 14,
  membershipExpiryDays: 7,
  consecutiveMissedSessions: 3,
};

const UPCOMING_STATUSES = new Set<TrainerAppointment['status']>([
  'CONFIRMED',
  'PENDING_CONFIRMATION',
]);

const ACTIVE_DAILY_STATUSES = new Set<TrainerAppointment['status']>([
  'CONFIRMED',
  'PENDING_CONFIRMATION',
  'COMPLETED',
  'NO_SHOW',
]);

/**
 * Evaluates SRS FR-RPT-12 attention criteria across assigned members only:
 * 1) No check-in for >= `inactivityDays` (default 14)
 * 2) Membership expiring within `membershipExpiryDays` (default 7)
 * 3) >= `consecutiveMissedSessions` consecutive missed scheduled sessions (default 3)
 */
export function deriveMembersRequiringAttention(
  assignedMembers: AssignedMemberRecord[],
  thresholds: AttentionThresholds = DEFAULT_ATTENTION_THRESHOLDS
): MemberRequiringAttention[] {
  const flagged: MemberRequiringAttention[] = [];

  for (const member of assignedMembers) {
    const reasons: AttentionReason[] = [];

    if (member.daysSinceLastCheckIn >= thresholds.inactivityDays) {
      reasons.push({
        kind: 'INACTIVE_CHECK_IN',
        label: `No check-in (${member.daysSinceLastCheckIn}d)`,
        detail: `Last branch check-in was ${member.daysSinceLastCheckIn} days ago`,
      });
    }

    if (member.daysUntilExpiry <= thresholds.membershipExpiryDays) {
      reasons.push({
        kind: 'EXPIRING_MEMBERSHIP',
        label:
          member.daysUntilExpiry <= 0
            ? 'Membership expired'
            : `Membership expiring (${member.daysUntilExpiry}d)`,
        detail:
          member.daysUntilExpiry <= 0
            ? 'Current membership term has ended'
            : `Membership expires in ${member.daysUntilExpiry} ${member.daysUntilExpiry === 1 ? 'day' : 'days'}`,
      });
    }

    if (member.consecutiveMissedSessions >= thresholds.consecutiveMissedSessions) {
      reasons.push({
        kind: 'MISSED_SESSIONS',
        label: `Missed sessions (${member.consecutiveMissedSessions} in a row)`,
        detail: `${member.consecutiveMissedSessions} scheduled sessions missed consecutively`,
      });
    }

    if (reasons.length > 0) {
      flagged.push({
        memberId: member.id,
        fullName: member.fullName,
        initials: member.initials,
        avatarUrl: member.avatarUrl,
        branchName: member.branchName,
        reasons,
        lastCheckInAt: member.lastCheckInAt,
        daysSinceLastCheckIn: member.daysSinceLastCheckIn,
        consecutiveMissedSessions: member.consecutiveMissedSessions,
        daysUntilExpiry: member.daysUntilExpiry,
      });
    }
  }

  // Prioritize members with multiple reasons, then consecutive missed sessions / inactivity.
  return flagged.sort((a, b) => {
    if (b.reasons.length !== a.reasons.length) return b.reasons.length - a.reasons.length;
    if (b.consecutiveMissedSessions !== a.consecutiveMissedSessions) {
      return b.consecutiveMissedSessions - a.consecutiveMissedSessions;
    }
    return b.daysSinceLastCheckIn - a.daysSinceLastCheckIn;
  });
}

/**
 * Normalizes a raw dashboard dataset (mock or API) into consistent UI-ready view data,
 * ensuring all overview statistics are strictly derived from the underlying records.
 */
export function buildTrainerDashboardData(
  dataset: TrainerDashboardDataset,
  source: 'mock' | 'api',
  thresholds: AttentionThresholds = DEFAULT_ATTENTION_THRESHOLDS,
  referenceDate: Date = new Date()
): TrainerDashboardData {
  const scopedMembers = dataset.assignedMembers.filter(
    (m) => m.trainerId === dataset.trainer.id && m.gymId === dataset.trainer.gymId
  );

  const todaysSchedule = [...dataset.todaysAppointments]
    .filter((apt) => apt.trainerId === dataset.trainer.id && apt.gymId === dataset.trainer.gymId)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const upcomingAppointments = todaysSchedule.filter((apt) => UPCOMING_STATUSES.has(apt.status));
  const activeDailyAppointments = todaysSchedule.filter((apt) =>
    ACTIVE_DAILY_STATUSES.has(apt.status)
  );

  const pendingPlanReviews = dataset.pendingPlanReviews.filter(
    (review) => review.trainerId === dataset.trainer.id && review.gymId === dataset.trainer.gymId
  );

  const openFollowUps = dataset.followUps
    .filter(
      (item) =>
        item.trainerId === dataset.trainer.id &&
        item.gymId === dataset.trainer.gymId &&
        item.status === 'OPEN'
    )
    .sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const membersRequiringAttention = deriveMembersRequiringAttention(scopedMembers, thresholds);

  return {
    generatedAt: referenceDate.toISOString(),
    source,
    thresholds,
    trainer: dataset.trainer,
    stats: {
      assignedMembersCount: scopedMembers.length,
      todaysAppointmentsCount: activeDailyAppointments.length,
      upcomingAppointmentsTodayCount: upcomingAppointments.length,
      nextAppointmentTime: upcomingAppointments[0]?.startTime ?? null,
      pendingPlanReviewsCount: pendingPlanReviews.length,
      openFollowUpsCount: openFollowUps.length,
      overdueFollowUpsCount: openFollowUps.filter((item) => item.isOverdue).length,
    },
    todaysSchedule,
    membersRequiringAttention,
    pendingPlanReviews,
    upcomingFollowUps: openFollowUps,
    progressSummary: dataset.progressSummary,
  };
}

export class TrainerDashboardUnavailableError extends Error {
  constructor(message = 'Trainer dashboard data could not be loaded.') {
    super(message);
    this.name = 'TrainerDashboardUnavailableError';
  }
}

export async function getTrainerDashboardData(context?: {
  trainerId?: string;
  trainerName?: string;
  gymId?: string;
  gymName?: string;
}): Promise<TrainerDashboardData> {
  if (!isMockDataEnabled()) {
    // Backend endpoints for the Trainer Dashboard are not implemented yet.
    throw new TrainerDashboardUnavailableError(
      'Trainer dashboard service is not connected to a live backend API yet.'
    );
  }

  const dataset = createMockTrainerDashboardDataset({
    trainerId: context?.trainerId,
    trainerName: context?.trainerName,
    gymId: context?.gymId,
    gymName: context?.gymName,
  });

  // Merge any member-submitted FR-AI-16 drafts awaiting review for this trainer & gym.
  const trainerId = context?.trainerId ?? dataset.trainer.id;
  const gymId = context?.gymId ?? dataset.trainer.gymId;
  const submittedDrafts = mockDraftStore(trainerId, gymId).drafts.filter(
    (d) =>
      d.id.startsWith('ai-draft-demo-') &&
      d.trainerId === trainerId &&
      d.gymId === gymId &&
      isAwaitingDecision(d)
  );
  for (const draft of submittedDrafts) {
    if (!dataset.pendingPlanReviews.some((r) => r.id === draft.id)) {
      dataset.pendingPlanReviews.unshift({
        id: draft.id,
        trainerId: draft.trainerId,
        gymId: draft.gymId,
        memberId: draft.memberId,
        memberName: draft.memberName,
        planTitle: draft.title,
        changeSummary: draft.rationale,
        sourceLabel:
          draft.kind === 'NEW_PLAN' ? 'AI-Generated Draft' : 'AI-Suggested Plan Change',
        createdAt: draft.createdAt,
        status: draft.state === 'NEEDS_REVISION' ? 'NEEDS_REVISION' : 'PENDING_REVIEW',
      });
    }
  }

  return buildTrainerDashboardData(dataset, 'mock');
}
