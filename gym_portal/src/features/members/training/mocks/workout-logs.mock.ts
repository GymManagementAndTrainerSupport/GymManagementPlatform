// ⚠️ DEVELOPMENT MOCK DATA — persisted in memory for the running dev session so
// logging a completed workout updates session history and prevents duplicate logs.
import type { MemberWorkoutLogRecord } from '../types/member-training.types';
import { getMockExercisesForPlan } from './workout-exercises.mock';
import { createMockScheduledSessions } from './workout-plans.mock';

const logStore = new Map<string, MemberWorkoutLogRecord[]>();

function seedInitialLogs(
  memberId: string,
  gymId: string,
  referenceDate: Date
): MemberWorkoutLogRecord[] {
  const todayIso = referenceDate.toISOString().slice(0, 10);
  const sessions = createMockScheduledSessions({
    memberId,
    gymId,
    planId: 'wplan-demo-1',
    referenceDate,
  });
  const exercises = getMockExercisesForPlan('wplan-demo-1');

  // Seed completed logs for past sessions BEFORE today (leaving one past session unlogged so
  // "Missed" status is demonstrated alongside "Completed", "Today", and "Upcoming").
  const pastSessions = sessions.filter((s) => s.scheduledDate < todayIso);
  const logs: MemberWorkoutLogRecord[] = [];

  pastSessions.forEach((sess, index) => {
    // Keep the most recent past session unlogged as a realistic "Missed" example when multiple exist.
    if (pastSessions.length > 1 && index === pastSessions.length - 1) return;

    const sessExercises = exercises.filter((ex) => ex.dayNumber === sess.dayNumber);
    logs.push({
      id: `wlog-seed-${sess.id}`,
      planId: sess.planId,
      scheduledSessionId: sess.id,
      memberId,
      gymId,
      dayNumber: sess.dayNumber,
      date: sess.scheduledDate,
      completedAt: `${sess.scheduledDate}T10:15:00.000Z`,
      completionState: 'COMPLETED',
      exercises: sessExercises.map((ex) => ({
        exerciseId: ex.id,
        exerciseName: ex.name,
        completed: true,
        actualSets: ex.targetSets,
        actualReps: ex.targetReps,
        actualWeightKg: ex.targetWeightKg,
      })),
      note: index === 0 ? 'Felt strong on goblet squats.' : null,
    });
  });

  return logs;
}

export function getMockWorkoutLogsForMember(options?: {
  memberId?: string;
  gymId?: string;
  referenceDate?: Date;
}): MemberWorkoutLogRecord[] {
  const memberId = options?.memberId ?? 'demo-user-member';
  const gymId = options?.gymId ?? 'mock-gym-a';
  const key = `${memberId}:${gymId}`;

  let existing = logStore.get(key);
  if (!existing) {
    existing = seedInitialLogs(memberId, gymId, options?.referenceDate ?? new Date());
    logStore.set(key, existing);
  }
  return existing;
}

export function resetMockTrainingStore(): void {
  logStore.clear();
}
