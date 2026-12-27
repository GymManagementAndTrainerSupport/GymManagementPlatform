import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  canChangeStatus,
  exercisesByDay,
  hasErrors,
  normalizePlanInput,
  validatePlanInput,
} from '../lib/plan-rules';
import { DEFAULT_PLANS_QUERY, filterPlans } from '../lib/plans-query';
import {
  createWorkoutPlan,
  getTrainingPlans,
  setWorkoutPlanStatus,
  updateWorkoutPlan,
} from '../services/training-plans.service';
import type { WorkoutPlanInput } from '../types/training-plans.types';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };
const valid: WorkoutPlanInput = {
  memberId: 'mem-101',
  title: '  Test Plan  ',
  goal: 'Build strength',
  exercises: [
    { day: 2, exercise: 'Bench press', sets: 3, reps: '8', restSeconds: 90, notes: '  ' },
    { day: 1, exercise: 'Squat', sets: 4, reps: '6', restSeconds: null, notes: null },
  ],
};

describe('plan rules', () => {
  it('accepts a complete plan and tidies it', () => {
    expect(hasErrors(validatePlanInput(valid))).toBe(false);
    const clean = normalizePlanInput(valid);
    expect(clean.title).toBe('Test Plan');
    expect(clean.exercises.map((e) => e.day)).toEqual([1, 2]);
    expect(clean.exercises[1].notes).toBeNull();
  });

  it('points at what is missing or out of range', () => {
    const errors = validatePlanInput({
      memberId: '',
      title: '',
      goal: '',
      exercises: [{ day: 9, exercise: 'x', sets: 1, reps: '1', restSeconds: null, notes: null }],
    });
    expect(errors.memberId && errors.title && errors.goal).toBeTruthy();
    expect(errors.rows?.[0]).toMatch(/day/i);
    expect(validatePlanInput({ ...valid, exercises: [] }).exercises).toBeTruthy();
    expect(
      validatePlanInput({ ...valid, exercises: [{ ...valid.exercises[0], sets: 0 }] }).rows?.[0]
    ).toMatch(/sets/i);
  });

  it('allows only forward status changes; archived plans stay archived', () => {
    expect(canChangeStatus('DRAFT', 'ACTIVE')).toBe(true);
    expect(canChangeStatus('ACTIVE', 'ARCHIVED')).toBe(true);
    expect(canChangeStatus('ACTIVE', 'DRAFT')).toBe(false);
    expect(canChangeStatus('ARCHIVED', 'ACTIVE')).toBe(false);
    expect(exercisesByDay(normalizePlanInput(valid).exercises).map(([day]) => day)).toEqual([1, 2]);
  });
});

describe('training plans service (sample data)', () => {
  // Sample data is off outside development; these tests run the sample service on purpose.
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it("lists only this trainer's plans for assigned members, without AI drafts", async () => {
    const data = await getTrainingPlans(ctx);
    expect(data.plans.every((p) => p.trainerId === ctx.trainerId)).toBe(true);
    expect(data.plans.map((p) => p.id)).not.toContain('wp-901');
    expect(data.pendingAiDrafts).toBeGreaterThan(0);
    // An approved AI draft is a plan; pending drafts are not in the list at all.
    expect(data.plans.filter((p) => p.origin === 'AI_APPROVED').length).toBeGreaterThan(0);
    expect(data.plans.every((p) => ['DRAFT', 'ACTIVE', 'ARCHIVED'].includes(p.status))).toBe(true);
  });

  it('creates, edits, activates and archives, and refuses members who are not assigned', async () => {
    const created = await createWorkoutPlan(ctx, valid, 'DRAFT');
    expect(created.ok && created.plan.status).toBe('DRAFT');
    if (!created.ok) return;
    expect(created.plan.origin).toBe('TRAINER');

    const edited = await updateWorkoutPlan(ctx, created.plan.id, { ...valid, title: 'Renamed' });
    expect(edited.ok && edited.plan.title).toBe('Renamed');
    expect((await setWorkoutPlanStatus(ctx, created.plan.id, 'ACTIVE')).ok).toBe(true);
    expect((await setWorkoutPlanStatus(ctx, created.plan.id, 'ARCHIVED')).ok).toBe(true);
    expect(await updateWorkoutPlan(ctx, created.plan.id, valid)).toEqual({
      ok: false,
      reason: 'not_editable',
    });

    const foreign = await createWorkoutPlan(ctx, { ...valid, memberId: 'mem-901' }, 'ACTIVE');
    expect(foreign.ok).toBe(false);
    expect(await setWorkoutPlanStatus(ctx, 'wp-901', 'ARCHIVED')).toEqual({
      ok: false,
      reason: 'not_found',
    });
  });

  it('searches plan and member names and filters by status and member', async () => {
    const { plans } = await getTrainingPlans(ctx);
    expect(
      filterPlans(plans, { ...DEFAULT_PLANS_QUERY, search: 'hanna' }).every(
        (p) => p.memberName === 'Hanna Girma'
      )
    ).toBe(true);
    expect(filterPlans(plans, { ...DEFAULT_PLANS_QUERY, search: '5x5' })[0].title).toContain('5x5');
    expect(
      filterPlans(plans, { ...DEFAULT_PLANS_QUERY, status: 'ARCHIVED' }).every(
        (p) => p.status === 'ARCHIVED'
      )
    ).toBe(true);
    expect(
      filterPlans(plans, { ...DEFAULT_PLANS_QUERY, memberId: 'mem-106' }).length
    ).toBeGreaterThanOrEqual(2);
  });
});
