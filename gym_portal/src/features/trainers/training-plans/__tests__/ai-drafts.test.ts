import { beforeAll, describe, expect, it, vi } from 'vitest';
import { countChanges, diffExercises } from '../lib/plan-diff';
import {
  approveAiDraft,
  editAiDraft,
  getAiDraft,
  getAiDrafts,
  rejectAiDraft,
} from '../services/ai-drafts.service';
import { getTrainingPlans, getWorkoutPlan } from '../services/training-plans.service';
import type { WorkoutExercise } from '../types/training-plans.types';

// Its own trainer id: a fresh sample store, independent of other test files.
const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-review' };
const ex = (day: number, exercise: string, sets: number, reps = '10'): WorkoutExercise => ({
  id: `${day}-${exercise}`,
  day,
  exercise,
  sets,
  reps,
  restSeconds: 60,
  notes: null,
});

describe('plan change comparison', () => {
  it('finds changed, new and removed exercises by day and name', () => {
    const changes = diffExercises(
      [ex(1, 'Squat', 4), ex(1, 'Lunge', 3), ex(2, 'Row', 3)],
      [ex(1, 'squat', 5), ex(2, 'Row', 3), ex(2, 'Plank', 3)]
    );
    expect(countChanges(changes)).toEqual({ added: 1, removed: 1, changed: 1 });
    expect(changes.find((c) => c.type === 'same')).toBeTruthy();
  });
});

describe('AI draft review (sample data)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it('lists the three drafts awaiting this trainer and counts them on the plans page', async () => {
    const { awaiting, decided } = await getAiDrafts(ctx);
    expect(awaiting.map((d) => d.id).sort()).toEqual(['draft-301', 'draft-302', 'draft-303']);
    expect(decided).toEqual([]);
    expect((await getTrainingPlans(ctx)).pendingAiDrafts).toBe(3);
  });

  it('only creates a plan when a new-plan draft is approved, marked as from AI', async () => {
    const before = (await getTrainingPlans(ctx)).plans.length;
    const edited = await editAiDraft(ctx, 'draft-302', {
      title: 'Edited hybrid plan',
      goal: 'Run a half marathon',
      exercises: [
        { day: 1, exercise: 'Easy run', sets: 1, reps: '20 min', restSeconds: null, notes: null },
      ],
    });
    expect(edited.ok && edited.draft.state).toBe('NEEDS_REVISION');
    expect((await getTrainingPlans(ctx)).plans.length).toBe(before);

    const approved = await approveAiDraft(ctx, 'draft-302', true);
    expect(approved.ok).toBe(true);
    if (!approved.ok || !approved.plan) return;
    expect(approved.plan).toMatchObject({
      origin: 'AI_APPROVED',
      status: 'ACTIVE',
      title: 'Edited hybrid plan',
      memberId: 'mem-107',
    });
    expect((await getTrainingPlans(ctx)).plans.length).toBe(before + 1);
    // A decided draft can't be approved again.
    expect(await approveAiDraft(ctx, 'draft-302', true)).toEqual({ ok: false, reason: 'decided' });
  });

  it('applies an approved plan change to its plan, keeping the plan status', async () => {
    const { draft, target } = await getAiDraft(ctx, 'draft-303');
    expect(target?.id).toBe('wp-301');
    const approved = await approveAiDraft(ctx, 'draft-303', false);
    expect(approved.ok).toBe(true);
    const plan = (await getWorkoutPlan(ctx, 'wp-301')).plan;
    expect(plan?.status).toBe(target?.status);
    expect(plan?.exercises.find((e) => e.exercise === 'Barbell back squat')?.sets).toBe(
      draft?.exercises.find((e) => e.exercise === 'Barbell back squat')?.sets
    );
  });

  it('rejecting leaves the plan unchanged', async () => {
    const before = (await getWorkoutPlan(ctx, 'wp-304')).plan;
    const rejected = await rejectAiDraft(ctx, 'draft-301', 'Not yet');
    expect(rejected.ok && rejected.draft).toMatchObject({
      state: 'REJECTED',
      rejectionReason: 'Not yet',
    });
    expect((await getWorkoutPlan(ctx, 'wp-304')).plan).toEqual(before);
    expect((await getAiDrafts(ctx)).awaiting).toEqual([]);
  });
});
