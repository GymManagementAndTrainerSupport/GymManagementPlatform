import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  type BodyMeasurementInput,
  validateBodyMeasurementInput,
} from '@/shared/utils/measurement-validation';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import { getTrainingPlans } from '../../training-plans/services/training-plans.service';
import { computeProgressOverview, isWithinRange } from '../lib/progress-metrics';
import {
  appendMockTrainerMeasurement,
  createMockWorkoutProgressLogs,
  getMockTrainerMeasurementsStore,
  supersedeMockTrainerMeasurement,
} from '../mocks/member-progress.mock';
import type {
  BodyMeasurementRecord,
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

  const measurements = getMockTrainerMeasurementsStore({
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

  const activeMeasurements = measurements.filter((record) => !record.supersededById);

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
    overview: computeProgressOverview(activeMeasurements, workoutLogs, range, referenceDate),
    measurements,
    workoutLogs,
    aiInsightsAvailable: false,
    source,
  });
}

export type TrainerMeasurementMutationResult =
  | { ok: true; record: BodyMeasurementRecord; detail: MemberProgressDetail }
  | { ok: false; message: string };

/**
 * Records a new body measurement for an assigned member (SRS FR-PRG-01, FR-PRG-02).
 */
export async function recordTrainerMemberMeasurement(
  ctx: ProgressTrainerContext,
  memberId: string,
  input: BodyMeasurementInput,
  range: ProgressTimeRange = '30d',
  referenceDate: Date = new Date()
): Promise<TrainerMeasurementMutationResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Measurement recording is not connected to a live backend API yet.',
    };
  }

  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getAssignedProgressMembers(ctx);
  const member = members.find((m) => m.id === memberId);
  if (!member) {
    return { ok: false, message: 'This member is not assigned to you.' };
  }

  const validation = validateBodyMeasurementInput(input, referenceDate);
  if (!validation.ok) {
    return { ok: false, message: validation.message };
  }

  // Ensure store is initialized before appending
  getMockTrainerMeasurementsStore({ trainerId: ctx.trainerId, gymId, referenceDate });

  const record: BodyMeasurementRecord = {
    id: `ms-trn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trainerId: ctx.trainerId,
    gymId,
    memberId: member.id,
    recordedAt: validation.recordedAtIso,
    ...validation.fields,
    notes: validation.notes,
  };

  appendMockTrainerMeasurement(ctx.trainerId, gymId, record);

  const detail = await getMemberProgressDetail(ctx, member.id, range, referenceDate);
  if (!detail) {
    return { ok: false, message: 'Unable to reload member progress after saving.' };
  }
  return { ok: true, record, detail };
}

/**
 * Corrects a previously recorded measurement while preserving the superseded entry in history
 * per SRS FR-PRG-07.
 */
export async function correctTrainerMemberMeasurement(
  ctx: ProgressTrainerContext,
  memberId: string,
  targetRecordId: string,
  input: BodyMeasurementInput,
  range: ProgressTimeRange = '30d',
  referenceDate: Date = new Date()
): Promise<TrainerMeasurementMutationResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Measurement correction is not connected to a live backend API yet.',
    };
  }

  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getAssignedProgressMembers(ctx);
  const member = members.find((m) => m.id === memberId);
  if (!member) {
    return { ok: false, message: 'This member is not assigned to you.' };
  }

  const existing = getMockTrainerMeasurementsStore({
    trainerId: ctx.trainerId,
    gymId,
    referenceDate,
  }).find(
    (r) =>
      r.id === targetRecordId &&
      r.trainerId === ctx.trainerId &&
      r.gymId === gymId &&
      r.memberId === member.id
  );

  if (!existing) {
    return { ok: false, message: 'Measurement record could not be found.' };
  }
  if (existing.supersededById) {
    return { ok: false, message: 'This measurement entry has already been corrected.' };
  }

  const validation = validateBodyMeasurementInput(input, referenceDate);
  if (!validation.ok) {
    return { ok: false, message: validation.message };
  }

  const replacement: BodyMeasurementRecord = {
    id: `ms-corr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trainerId: ctx.trainerId,
    gymId,
    memberId: member.id,
    recordedAt: validation.recordedAtIso,
    ...validation.fields,
    notes: validation.notes,
    correctedFromId: existing.id,
  };

  supersedeMockTrainerMeasurement(ctx.trainerId, gymId, existing.id, replacement);

  const detail = await getMemberProgressDetail(ctx, member.id, range, referenceDate);
  if (!detail) {
    return { ok: false, message: 'Unable to reload member progress after correcting.' };
  }
  return { ok: true, record: replacement, detail };
}
