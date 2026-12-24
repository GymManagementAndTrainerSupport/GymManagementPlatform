import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import { getTrainingPlans } from '../../training-plans/services/training-plans.service';
import { computeProgressOverview, isWithinRange } from '../lib/progress-metrics';
import {
  createMockMemberMeasurements,
  createMockWorkoutProgressLogs,
} from '../mocks/member-progress.mock';
import type {
  MemberProgressDetail,
  ProgressMemberSummary,
  ProgressTimeRange,
} from '../types/member-progress.types';

// Trainer Member Progress data-access layer.
//
// TODO(api): gym_services and src/shared/lib/api-client.ts have no progress, measurement, or
// workout-log endpoints yet (no OpenAPI contract). Expected endpoints scoped to the signed-in
// trainer and active gym:
//   GET /trainer/members                          -> assigned member summaries + active plan/goal
//   GET /trainer/members/{memberId}/progress?range=30d|90d|all
//       -> { measurements: BodyMeasurementRecord[], workoutLogs: WorkoutProgressLog[] }
// Real API calls and development sample data are kept separate so failures surface explicitly
// instead of silently falling back to mock data.

export class MemberProgressUnavailableError extends Error {
  constructor(message = 'Member progress is not connected to a live backend API yet.') {
    super(message);
    this.name = 'MemberProgressUnavailableError';
  }
}

export type ProgressTrainerContext = { trainerId: string; gymId: string | undefined };

export async function getAssignedProgressMembers(
  ctx: ProgressTrainerContext
): Promise<{ members: ProgressMemberSummary[]; source: 'mock' | 'api' }> {
  if (!isMockDataEnabled()) {
    throw new MemberProgressUnavailableError();
  }

  const [{ members, source }, { plans }] = await Promise.all([
    getTrainerMembers({ trainerId: ctx.trainerId, gymId: ctx.gymId }),
    getTrainingPlans(ctx),
  ]);

  const activePlanByMember = new Map<string, string>();
  for (const plan of plans) {
    if (plan.status === 'ACTIVE' && !activePlanByMember.has(plan.memberId)) {
      activePlanByMember.set(plan.memberId, plan.title);
    }
  }

  return {
    members: members.map((member) => ({
      id: member.id,
      fullName: member.fullName,
      initials: member.initials,
      memberCode: member.memberCode,
      branchName: member.branchName,
      fitnessGoal: member.fitnessGoal,
      activePlanTitle: activePlanByMember.get(member.id) ?? null,
      lastCheckInAt: member.lastCheckInAt,
    })),
    source,
  };
}

export async function getMemberProgressDetail(
  ctx: ProgressTrainerContext,
  memberId: string,
  range: ProgressTimeRange = '30d',
  referenceDate: Date = new Date()
): Promise<MemberProgressDetail | null> {
  if (!isMockDataEnabled()) {
    throw new MemberProgressUnavailableError();
  }

  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members, source } = await getAssignedProgressMembers(ctx);
  const member = members.find((m) => m.id === memberId);
  if (!member) return null;

  const measurements = createMockMemberMeasurements({
    trainerId: ctx.trainerId,
    gymId,
    referenceDate,
  })
    .filter(
      (record) =>
        record.trainerId === ctx.trainerId &&
        record.gymId === gymId &&
        record.memberId === member.id &&
        isWithinRange(record.recordedAt, range, referenceDate)
    )
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  const workoutLogs = createMockWorkoutProgressLogs({
    trainerId: ctx.trainerId,
    gymId,
    referenceDate,
  })
    .filter(
      (log) =>
        log.trainerId === ctx.trainerId &&
        log.gymId === gymId &&
        log.memberId === member.id &&
        isWithinRange(log.loggedAt, range, referenceDate)
    )
    .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));

  return structuredClone({
    member,
    range,
    overview: computeProgressOverview(measurements, workoutLogs, range, referenceDate),
    measurements,
    workoutLogs,
    aiInsightsAvailable: false,
    source,
  });
}
