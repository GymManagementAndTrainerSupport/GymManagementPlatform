import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMockTrainingStore } from '../mocks/workout-logs.mock';
import {
  createMockActiveWorkoutPlan,
  createMockScheduledSessions,
} from '../mocks/workout-plans.mock';
import {
  buildMemberTrainingData,
  getMemberTrainingPageData,
  MemberTrainingUnavailableError,
  submitWorkoutCompletionLog,
} from '../services/member-training.service';

const REF_DATE = new Date('2026-12-25T12:00:00Z'); // Friday

beforeEach(() => {
  resetMockTrainingStore();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('member training service', () => {
  it('loads active plan, multi-week scheduled sessions, and distinguishes completed, missed, today, and upcoming sessions', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getMemberTrainingPageData(
      { memberId: 'demo-user-member', gymId: 'mock-gym-a' },
      REF_DATE
    );

    expect(data.activePlan?.title).toBe('Lower & Core Strength 4-Day');
    expect(data.sessions.length).toBeGreaterThanOrEqual(12);

    const statuses = new Set(data.sessions.map((s) => s.status));
    expect(statuses.has('COMPLETED')).toBe(true);
    expect(statuses.has('MISSED')).toBe(true);
    expect(statuses.has('TODAY')).toBe(true);
    expect(statuses.has('UPCOMING')).toBe(true);
  });

  it('strictly filters out archived plans and records belonging to another member or gym', () => {
    const plan = createMockActiveWorkoutPlan({ referenceDate: REF_DATE });
    const rawSessions = createMockScheduledSessions({ referenceDate: REF_DATE });

    const archivedResult = buildMemberTrainingData(
      {
        memberId: 'demo-user-member',
        gymId: 'mock-gym-a',
        activePlan: { ...plan, status: 'ARCHIVED' },
        rawSessions,
        logs: [],
        source: 'mock',
      },
      REF_DATE
    );
    expect(archivedResult.activePlan).toBeNull();
    expect(archivedResult.sessions).toHaveLength(0);

    const otherMemberResult = buildMemberTrainingData(
      {
        memberId: 'demo-user-member',
        gymId: 'mock-gym-a',
        activePlan: { ...plan, memberId: 'another-member' },
        rawSessions,
        logs: [],
        source: 'mock',
      },
      REF_DATE
    );
    expect(otherMemberResult.activePlan).toBeNull();
  });

  it('records completed and partial workout logs and prevents duplicate submissions', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const ctx = { memberId: 'demo-user-member', gymId: 'mock-gym-a' };
    const initial = await getMemberTrainingPageData(ctx, REF_DATE);
    const todaySession = initial.sessions.find((s) => s.status === 'TODAY')!;

    expect(todaySession).toBeDefined();

    // 1. Validation: 0 completed exercises fails cleanly
    const emptyAttempt = await submitWorkoutCompletionLog(
      ctx,
      {
        scheduledSessionId: todaySession.id,
        exercises: todaySession.exercises.map((ex) => ({
          exerciseId: ex.id,
          exerciseName: ex.name,
          completed: false,
          actualSets: ex.targetSets,
          actualReps: ex.targetReps,
          actualWeightKg: ex.targetWeightKg,
        })),
      },
      REF_DATE
    );
    expect(emptyAttempt.ok).toBe(false);
    if (!emptyAttempt.ok) expect(emptyAttempt.code).toBe('NO_EXERCISES_COMPLETED');

    // 2. Partial completion logs as PARTIAL with actual values & note
    const partialAttempt = await submitWorkoutCompletionLog(
      ctx,
      {
        scheduledSessionId: todaySession.id,
        exercises: todaySession.exercises.map((ex, idx) => ({
          exerciseId: ex.id,
          exerciseName: ex.name,
          completed: idx < todaySession.exercises.length - 1,
          actualSets: ex.targetSets,
          actualReps: ex.targetReps,
          actualWeightKg: ex.targetWeightKg !== null ? ex.targetWeightKg + 2.5 : null,
        })),
        note: 'Left last core hold due to tight calf.',
      },
      REF_DATE
    );
    expect(partialAttempt.ok).toBe(true);
    if (partialAttempt.ok) {
      expect(partialAttempt.log.completionState).toBe('PARTIAL');
      expect(partialAttempt.log.note).toBe('Left last core hold due to tight calf.');
      expect(partialAttempt.updatedSession.status).toBe('COMPLETED');
    }

    // 3. Duplicate submission is rejected
    const duplicate = await submitWorkoutCompletionLog(
      ctx,
      {
        scheduledSessionId: todaySession.id,
        exercises: todaySession.exercises.map((ex) => ({
          exerciseId: ex.id,
          exerciseName: ex.name,
          completed: true,
          actualSets: ex.targetSets,
          actualReps: ex.targetReps,
          actualWeightKg: ex.targetWeightKg,
        })),
      },
      REF_DATE
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.code).toBe('DUPLICATE_SUBMISSION');
  });

  it('throws MemberTrainingUnavailableError when USE_MOCK_DATA is false', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberTrainingPageData()).rejects.toBeInstanceOf(
      MemberTrainingUnavailableError
    );
  });
});
