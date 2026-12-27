import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getMockWorkoutLogsForMember } from '../mocks/workout-logs.mock';
import {
  createMockActiveWorkoutPlan,
  createMockScheduledSessions,
  type RawMockScheduledSession,
} from '../mocks/workout-plans.mock';
import type {
  CompleteWorkoutInput,
  CompleteWorkoutResult,
  MemberActiveWorkoutPlan,
  MemberScheduledWorkoutSession,
  MemberSessionStatus,
  MemberTrainingPageData,
  MemberWorkoutLogRecord,
} from '../types/member-training.types';

// Member Training data-access layer.
//
// TODO(api): gym_services does not yet expose member training endpoints or OpenAPI contracts.
// Replace mock retrieval and submission below with authenticated calls once Modules 7 & 10 are built:
//   - GET  /workout-plans/me/active      (FR-TRN-05/06: published active workout plan only)
//   - GET  /workout-sessions/me          (FR-TRN-09/10: scheduled sessions + completion statuses)
//   - GET  /workout-logs/me              (FR-PRG-03: member's logged sessions)
//   - POST /workout-logs                 (FR-PRG-03: record completed workout session)

export class MemberTrainingUnavailableError extends Error {
  constructor(message = 'Training plan and schedule data could not be loaded.') {
    super(message);
    this.name = 'MemberTrainingUnavailableError';
  }
}

export function deriveSessionStatus(
  scheduledDate: string,
  todayDate: string,
  matchingLog: MemberWorkoutLogRecord | undefined
): MemberSessionStatus {
  if (matchingLog) return 'COMPLETED';
  if (scheduledDate < todayDate) return 'MISSED';
  if (scheduledDate === todayDate) return 'TODAY';
  return 'UPCOMING';
}

export function buildMemberTrainingData(
  input: {
    memberId: string;
    gymId: string;
    activePlan: MemberActiveWorkoutPlan | null;
    rawSessions: RawMockScheduledSession[];
    logs: MemberWorkoutLogRecord[];
    source: 'mock' | 'api';
  },
  referenceDate: Date = new Date()
): MemberTrainingPageData {
  const todayDate = referenceDate.toISOString().slice(0, 10);

  // SRS FR-TRN-06: member sees ONLY active plans belonging strictly to them in this gym.
  const activePlan =
    input.activePlan &&
    input.activePlan.memberId === input.memberId &&
    input.activePlan.gymId === input.gymId &&
    input.activePlan.status === 'ACTIVE'
      ? input.activePlan
      : null;

  const scopedLogs = input.logs.filter(
    (log) => log.memberId === input.memberId && log.gymId === input.gymId
  );

  const sessions: MemberScheduledWorkoutSession[] = activePlan
    ? input.rawSessions
        .filter(
          (sess) =>
            sess.memberId === input.memberId &&
            sess.gymId === input.gymId &&
            sess.planId === activePlan.id
        )
        .map((sess) => {
          const matchingLog = scopedLogs.find((log) => log.scheduledSessionId === sess.id);
          return {
            ...sess,
            status: deriveSessionStatus(sess.scheduledDate, todayDate, matchingLog),
            logId: matchingLog?.id ?? null,
          };
        })
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    : [];

  return {
    generatedAt: referenceDate.toISOString(),
    todayDate,
    source: input.source,
    activePlan,
    sessions,
    workoutLogs: scopedLogs,
  };
}

export async function getMemberTrainingPageData(
  context?: {
    memberId?: string;
    gymId?: string;
  },
  referenceDate: Date = new Date()
): Promise<MemberTrainingPageData> {
  if (!isMockDataEnabled()) {
    throw new MemberTrainingUnavailableError(
      'My Training service is not connected to a live backend API yet.'
    );
  }

  const memberId = context?.memberId ?? 'demo-user-member';
  const gymId = context?.gymId ?? 'mock-gym-a';

  const activePlan = createMockActiveWorkoutPlan({ memberId, gymId, referenceDate });
  const rawSessions = createMockScheduledSessions({
    memberId,
    gymId,
    planId: activePlan.id,
    referenceDate,
  });
  const logs = getMockWorkoutLogsForMember({ memberId, gymId, referenceDate });

  return buildMemberTrainingData(
    {
      memberId,
      gymId,
      activePlan,
      rawSessions,
      logs,
      source: 'mock',
    },
    referenceDate
  );
}

export async function submitWorkoutCompletionLog(
  context: {
    memberId: string;
    gymId: string;
  },
  input: CompleteWorkoutInput,
  referenceDate: Date = new Date()
): Promise<CompleteWorkoutResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: 'Workout logging service is unavailable without a live backend API.',
    };
  }

  const data = await getMemberTrainingPageData(context, referenceDate);
  const session = data.sessions.find((s) => s.id === input.scheduledSessionId);

  if (!session || !data.activePlan) {
    return {
      ok: false,
      code: 'SESSION_NOT_FOUND',
      message: 'Scheduled workout session could not be found.',
    };
  }

  const store = getMockWorkoutLogsForMember({
    memberId: context.memberId,
    gymId: context.gymId,
    referenceDate,
  });

  if (store.some((existing) => existing.scheduledSessionId === session.id)) {
    return {
      ok: false,
      code: 'DUPLICATE_SUBMISSION',
      message: 'This workout session has already been logged.',
    };
  }

  const completedCount = input.exercises.filter((ex) => ex.completed).length;
  if (completedCount === 0) {
    return {
      ok: false,
      code: 'NO_EXERCISES_COMPLETED',
      message: 'Mark at least one exercise as completed before saving your workout log.',
    };
  }

  const completionState: 'COMPLETED' | 'PARTIAL' =
    completedCount === session.exercises.length ? 'COMPLETED' : 'PARTIAL';

  const trimmedNote = input.note?.trim() ?? '';
  const newLog: MemberWorkoutLogRecord = {
    id: `wlog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    planId: data.activePlan.id,
    scheduledSessionId: session.id,
    memberId: context.memberId,
    gymId: context.gymId,
    dayNumber: session.dayNumber,
    date: session.scheduledDate,
    completedAt: referenceDate.toISOString(),
    completionState,
    exercises: input.exercises.map((ex) => ({
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      completed: Boolean(ex.completed),
      actualSets: Math.max(0, Number(ex.actualSets) || 0),
      actualReps: ex.actualReps.trim() || '—',
      actualWeightKg:
        ex.actualWeightKg !== null && Number.isFinite(ex.actualWeightKg)
          ? Math.max(0, ex.actualWeightKg)
          : null,
    })),
    note: trimmedNote.length > 0 ? trimmedNote : null,
  };

  store.push(newLog);

  return {
    ok: true,
    log: newLog,
    updatedSession: {
      ...session,
      status: 'COMPLETED',
      logId: newLog.id,
    },
  };
}
