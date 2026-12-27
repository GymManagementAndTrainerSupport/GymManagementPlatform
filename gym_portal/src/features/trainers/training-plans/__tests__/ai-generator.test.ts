import { beforeAll, describe, expect, it, vi } from 'vitest';
import { getAiDraft, getAiDrafts } from '../services/ai-drafts.service';
import {
  buildAiPayload,
  generateWorkoutDraft,
  getGeneratorContext,
} from '../services/ai-generator.service';
import { getTrainingPlans } from '../services/training-plans.service';
import type { TrainerConstraints } from '../types/ai-generator.types';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-generator' };
const constraints: TrainerConstraints = {
  trainingDays: 3,
  maxMinutes: null,
  intensity: 'MODERATE',
  focus: '',
  avoid: '',
};

describe('AI workout plan generator (sample backend)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it('loads the inputs for an assigned member only, and flags incomplete profiles', async () => {
    const liya = await getGeneratorContext(ctx, 'mem-107');
    expect(liya?.profile.limitations).toContain('Knee discomfort: avoid jumping');
    expect(liya?.equipment.length).toBeGreaterThan(0);
    expect((await getGeneratorContext(ctx, 'mem-104'))?.missing).toEqual([
      'goal',
      'experienceLevel',
    ]);
    expect(await getGeneratorContext(ctx, 'mem-901')).toBeNull();
  });

  it('sends the AI no name, phone, email or member code', async () => {
    const context = (await getGeneratorContext(ctx, 'mem-107'))!;
    const payload = JSON.stringify(buildAiPayload(context, constraints));
    expect(payload).not.toContain('Liya');
    expect(payload).not.toContain('Hailu');
    expect(payload).not.toMatch(/SGA-\d{4}/);
    expect(payload).toContain('mem-107');
  });

  it('saves a draft for review, never a plan, respecting limitations and out-of-order equipment', async () => {
    const plansBefore = (await getTrainingPlans(ctx)).plans.length;
    const result = await generateWorkoutDraft(ctx, { memberId: 'mem-107', constraints });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { draft } = await getAiDraft(ctx, result.draftId);
    expect(draft).toMatchObject({ kind: 'NEW_PLAN', state: 'PENDING_REVIEW', memberId: 'mem-107' });
    expect(new Set(draft!.exercises.map((e) => e.day)).size).toBe(3);
    const names = draft!.exercises.map((e) => e.exercise.toLowerCase()).join(' ');
    expect(names).not.toMatch(/jump|lunge/);
    // Kazanchis Branch has no barbells: no barbell exercises.
    expect(names).not.toMatch(/barbell/);
    expect((await getTrainingPlans(ctx)).plans.length).toBe(plansBefore);
    expect((await getAiDrafts(ctx)).awaiting.some((d) => d.id === result.draftId)).toBe(true);
  }, 10_000);

  it('refuses incomplete profiles, unassigned members and too many days, and reports AI failures', async () => {
    expect((await generateWorkoutDraft(ctx, { memberId: 'mem-104', constraints })).ok).toBe(false);
    expect(await generateWorkoutDraft(ctx, { memberId: 'mem-901', constraints })).toMatchObject({
      code: 'NOT_ASSIGNED',
    });
    expect(
      await generateWorkoutDraft(ctx, {
        memberId: 'mem-103',
        constraints: { ...constraints, trainingDays: 5 },
      })
    ).toMatchObject({ code: 'VALIDATION' });
    expect(
      await generateWorkoutDraft(ctx, { memberId: 'mem-101', constraints }, 'QUOTA_EXCEEDED')
    ).toMatchObject({ code: 'QUOTA_EXCEEDED' });
    expect(
      await generateWorkoutDraft(ctx, { memberId: 'mem-101', constraints }, 'AI_UNAVAILABLE')
    ).toMatchObject({ code: 'AI_UNAVAILABLE' });
    expect(
      await generateWorkoutDraft(ctx, { memberId: 'mem-101', constraints }, 'INVALID_OUTPUT')
    ).toMatchObject({ code: 'INVALID_OUTPUT' });
  }, 20_000);
});
