import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  canChangeDietStatus,
  dietScheduleDays,
  hasDietErrors,
  mealsByDay,
  normalizeDietPlanInput,
  validateDietPlanInput,
} from '../lib/diet-plan-rules';
import { DEFAULT_DIET_PLANS_QUERY, filterDietPlans } from '../lib/diet-plans-query';
import {
  createDietPlan,
  getDietPlan,
  getDietPlans,
  setDietPlanStatus,
  updateDietPlan,
} from '../services/diet-plans.service';
import type { DietPlanInput } from '../types/diet-plans.types';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };

const validInput: DietPlanInput = {
  memberId: 'mem-101',
  title: '  Lean Fueling Plan  ',
  goal: '  Support strength progression  ',
  durationWeeks: 6,
  dailyCalorieTarget: 2200,
  notes: '  ',
  meals: [
    {
      day: 2,
      mealType: 'DINNER',
      foodItems: 'Grilled salmon and rice',
      portion: '180 g fish, 1 cup rice',
      calories: 640,
      proteinGrams: 42,
      carbsGrams: 58,
      fatGrams: 22,
      description: '  ',
    },
    {
      day: 1,
      mealType: 'SNACK',
      foodItems: 'Greek yogurt with almonds',
      portion: '200 g yogurt, 15 g almonds',
      calories: null,
      proteinGrams: null,
      carbsGrams: null,
      fatGrams: null,
      description: null,
    },
    {
      day: 1,
      mealType: 'BREAKFAST',
      foodItems: 'Oatmeal and boiled eggs',
      portion: '1 cup oats, 2 eggs',
      calories: 480,
      proteinGrams: 24,
      carbsGrams: 54,
      fatGrams: 16,
      description: 'Morning meal',
    },
  ],
};

describe('diet plan rules', () => {
  it('validates and normalizes a complete diet plan ordered by day and meal slot', () => {
    expect(hasDietErrors(validateDietPlanInput(validInput))).toBe(false);
    const clean = normalizeDietPlanInput(validInput);
    expect(clean.title).toBe('Lean Fueling Plan');
    expect(clean.goal).toBe('Support strength progression');
    expect(clean.notes).toBeNull();
    expect(clean.meals.map((m) => [m.day, m.mealType])).toEqual([
      [1, 'BREAKFAST'],
      [1, 'SNACK'],
      [2, 'DINNER'],
    ]);
    expect(clean.meals[2].description).toBeNull();
    expect(dietScheduleDays({ meals: clean.meals })).toBe(2);
    expect(mealsByDay(clean.meals).map(([day]) => day)).toEqual([1, 2]);
  });

  it('flags missing required fields and out-of-range numeric values', () => {
    const errors = validateDietPlanInput({
      memberId: '',
      title: '',
      goal: '',
      durationWeeks: 0,
      dailyCalorieTarget: 200,
      notes: null,
      meals: [
        {
          day: 9,
          mealType: 'BREAKFAST',
          foodItems: 'Eggs',
          portion: '2 eggs',
          calories: null,
          proteinGrams: null,
          carbsGrams: null,
          fatGrams: null,
          description: null,
        },
      ],
    });
    expect(errors.memberId).toBeTruthy();
    expect(errors.title).toBeTruthy();
    expect(errors.goal).toBeTruthy();
    expect(errors.durationWeeks).toBeTruthy();
    expect(errors.dailyCalorieTarget).toBeTruthy();
    expect(errors.rows?.[0]).toMatch(/day/i);

    expect(validateDietPlanInput({ ...validInput, meals: [] }).meals).toBeTruthy();
    expect(
      validateDietPlanInput({
        ...validInput,
        meals: [{ ...validInput.meals[0], portion: '   ' }],
      }).rows?.[0]
    ).toMatch(/portion/i);
  });

  it('permits only forward status transitions and locks archived plans', () => {
    expect(canChangeDietStatus('DRAFT', 'ACTIVE')).toBe(true);
    expect(canChangeDietStatus('DRAFT', 'ARCHIVED')).toBe(true);
    expect(canChangeDietStatus('ACTIVE', 'ARCHIVED')).toBe(true);
    expect(canChangeDietStatus('ACTIVE', 'DRAFT')).toBe(false);
    expect(canChangeDietStatus('ARCHIVED', 'ACTIVE')).toBe(false);
  });
});

describe('diet plans service (sample data)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it("lists only the trainer's own diet plans for assigned members", async () => {
    const data = await getDietPlans(ctx);
    expect(data.plans.length).toBeGreaterThan(0);
    expect(data.plans.every((p) => p.trainerId === ctx.trainerId)).toBe(true);
    expect(data.plans.map((p) => p.id)).not.toContain('dp-901');
    expect(data.members.map((m) => m.id)).not.toContain('mem-901');
    expect(data.plans.every((p) => ['DRAFT', 'ACTIVE', 'ARCHIVED'].includes(p.status))).toBe(true);
  });

  it('creates, edits, activates and archives plans, and rejects unassigned members', async () => {
    const created = await createDietPlan(ctx, validInput, 'DRAFT');
    expect(created.ok && created.plan.status).toBe('DRAFT');
    if (!created.ok) return;

    const loaded = await getDietPlan(ctx, created.plan.id);
    expect(loaded.plan?.title).toBe('Lean Fueling Plan');

    const edited = await updateDietPlan(ctx, created.plan.id, {
      ...validInput,
      title: 'Updated Nutrition Plan',
      durationWeeks: 8,
    });
    expect(edited.ok && edited.plan.title).toBe('Updated Nutrition Plan');
    expect(edited.ok && edited.plan.durationWeeks).toBe(8);

    expect((await setDietPlanStatus(ctx, created.plan.id, 'ACTIVE')).ok).toBe(true);
    expect((await setDietPlanStatus(ctx, created.plan.id, 'ARCHIVED')).ok).toBe(true);
    expect(await updateDietPlan(ctx, created.plan.id, validInput)).toEqual({
      ok: false,
      reason: 'not_editable',
    });

    const foreignMember = await createDietPlan(
      ctx,
      { ...validInput, memberId: 'mem-901' },
      'ACTIVE'
    );
    expect(foreignMember.ok).toBe(false);
    expect(await setDietPlanStatus(ctx, 'dp-901', 'ARCHIVED')).toEqual({
      ok: false,
      reason: 'not_found',
    });
  });

  it('searches by plan or member name and filters by status and member', async () => {
    const { plans } = await getDietPlans(ctx);
    expect(
      filterDietPlans(plans, { ...DEFAULT_DIET_PLANS_QUERY, search: 'hanna' }).every(
        (p) => p.memberName === 'Hanna Girma'
      )
    ).toBe(true);
    expect(
      filterDietPlans(plans, { ...DEFAULT_DIET_PLANS_QUERY, search: 'hypertrophy' })[0].title
    ).toContain('Hypertrophy');
    expect(
      filterDietPlans(plans, { ...DEFAULT_DIET_PLANS_QUERY, status: 'ARCHIVED' }).every(
        (p) => p.status === 'ARCHIVED'
      )
    ).toBe(true);
    expect(
      filterDietPlans(plans, { ...DEFAULT_DIET_PLANS_QUERY, memberId: 'mem-106' }).length
    ).toBeGreaterThanOrEqual(2);
  });
});
