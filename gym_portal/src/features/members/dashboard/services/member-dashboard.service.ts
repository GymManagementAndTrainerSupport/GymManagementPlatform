import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { createMockMemberDashboardDataset } from '../mocks/member-dashboard.mock';
import type {
  MemberDashboardData,
  MemberDashboardDataset,
  MemberMembershipSummary,
  MemberRecentProgressSummary,
  MemberWorkoutOverview,
} from '../types/member-dashboard.types';

// Member Dashboard data-access layer.
//
// TODO(api): gym_services does not yet expose member dashboard endpoints or an OpenAPI contract.
// When the backend implements Modules 5, 6, 8, 9, 10 & 13, replace the `isMockDataEnabled()`
// branch below with authenticated `apiClient.get(...)` calls scoped strictly to the signed-in member:
//   - GET /member/dashboard                      (FR-RPT-10: unified member overview)
//   - GET /memberships/me                        (FR-MEM-15: member's own memberships & status)
//   - GET /workout-plans/me/active               (FR-TRN-06: member's current workout plan)
//   - GET /appointments?scope=member&upcoming=true (FR-APT-07: member's upcoming schedule)
//   - GET /progress/me/summary                   (FR-PRG-05, FR-PRG-10: logs & measurements summary)

const MS_PER_DAY = 86_400_000;

function computePercentage(completed: number, total: number): number {
  if (total <= 0 || completed <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((completed / total) * 100)));
}

function computeDaysRemaining(expiresAtIso: string, referenceDate: Date): number {
  const expiresMs = Date.parse(expiresAtIso);
  if (Number.isNaN(expiresMs)) return 0;
  const diffDays = Math.ceil((expiresMs - referenceDate.getTime()) / MS_PER_DAY);
  return Math.max(0, diffDays);
}

/**
 * Normalizes a raw Member Dashboard dataset (mock or API) into strictly member-scoped,
 * mathematically consistent view data.
 */
export function buildMemberDashboardData(
  dataset: MemberDashboardDataset,
  source: 'mock' | 'api',
  referenceDate: Date = new Date()
): MemberDashboardData {
  const { member } = dataset;

  const membership: MemberMembershipSummary | null =
    dataset.membership &&
    dataset.membership.memberId === member.id &&
    dataset.membership.gymId === member.gymId
      ? {
          ...dataset.membership,
          daysRemaining: computeDaysRemaining(dataset.membership.expiresAt, referenceDate),
        }
      : null;

  const activeWorkoutPlan: MemberWorkoutOverview | null =
    dataset.activeWorkoutPlan &&
    dataset.activeWorkoutPlan.memberId === member.id &&
    dataset.activeWorkoutPlan.gymId === member.gymId
      ? {
          ...dataset.activeWorkoutPlan,
          completionPercent: computePercentage(
            dataset.activeWorkoutPlan.completedSessions,
            dataset.activeWorkoutPlan.totalScheduledSessions
          ),
        }
      : null;

  const nextAppointment =
    [...dataset.upcomingAppointments]
      .filter((apt) => apt.memberId === member.id && apt.gymId === member.gymId)
      .sort((a, b) =>
        `${a.scheduledDate}T${a.startTime}`.localeCompare(`${b.scheduledDate}T${b.startTime}`)
      )[0] ?? null;

  const recentProgress: MemberRecentProgressSummary | null =
    dataset.recentProgress &&
    dataset.recentProgress.memberId === member.id &&
    dataset.recentProgress.gymId === member.gymId
      ? {
          ...dataset.recentProgress,
          workoutCompletionPercent: computePercentage(
            dataset.recentProgress.workoutsCompletedInPeriod,
            dataset.recentProgress.workoutsScheduledInPeriod
          ),
          visitGoalPercent: computePercentage(
            dataset.recentProgress.monthlyVisits,
            dataset.recentProgress.monthlyVisitTarget
          ),
        }
      : null;

  return {
    generatedAt: referenceDate.toISOString(),
    source,
    member,
    membership,
    activeWorkoutPlan,
    nextAppointment,
    recentProgress,
  };
}

export class MemberDashboardUnavailableError extends Error {
  constructor(message = 'Member dashboard data could not be loaded.') {
    super(message);
    this.name = 'MemberDashboardUnavailableError';
  }
}

export async function getMemberDashboardData(context?: {
  memberId?: string;
  memberName?: string;
  gymId?: string;
  gymName?: string;
}): Promise<MemberDashboardData> {
  if (!isMockDataEnabled()) {
    // Backend endpoints for the Member Dashboard are not implemented yet.
    throw new MemberDashboardUnavailableError(
      'Member dashboard service is not connected to a live backend API yet.'
    );
  }

  const dataset = createMockMemberDashboardDataset({
    memberId: context?.memberId,
    memberName: context?.memberName,
    gymId: context?.gymId,
    gymName: context?.gymName,
  });

  return buildMemberDashboardData(dataset, 'mock');
}
