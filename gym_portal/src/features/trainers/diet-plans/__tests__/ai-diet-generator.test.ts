import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  buildDietAiPayload,
  generateAiDietDraft,
  getAiDietGeneratorMembers,
  getAiDietMemberContext,
  saveAiDietDraftAsPlan,
  validateDietGenerationPreferences,
} from '../services/ai-diet-generator.service';
import type { DietGenerationPreferences } from '../types/ai-diet-generator.types';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };

const validPrefs: DietGenerationPreferences = {
  goal: 'Gain lean muscle mass',
  dietaryPreferences: 'Dairy-free, high-protein',
  mealsPerDay: 4,
  durationWeeks: 8,
  additionalInstructions: 'Keep weekday meals simple.',
};

describe('AI diet plan generator (sample data)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it('loads only assigned members and hides personal identifiers in AI payloads', async () => {
    const { members } = await getAiDietGeneratorMembers(ctx);
    expect(members.length).toBeGreaterThan(0);
    expect(members.map((m) => m.id)).not.toContain('mem-901');

    const ownContext = await getAiDietMemberContext(ctx, 'mem-101');
    expect(ownContext?.member.fullName).toBe('Selamawit Bekele');
    expect(ownContext?.profile.goal).toBe('Build strength');
    if (ownContext) {
      const payload = buildDietAiPayload(ownContext, validPrefs);
      expect(payload.memberRef).toBe('mem-101');
      expect(JSON.stringify(payload)).not.toContain('Selamawit');
      expect(JSON.stringify(payload)).not.toContain(ownContext.member.memberCode);
    }

    const foreignContext = await getAiDietMemberContext(ctx, 'mem-901');
    expect(foreignContext).toBeNull();
  });

  it('generates an unsaved structured draft respecting dietary restrictions and only persists after confirmation', async () => {
    const result = await generateAiDietDraft(ctx, {
      memberId: 'mem-101',
      preferences: validPrefs,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.draft.state).toBe('UNSAVED_AI_DRAFT');
    expect(result.draft.memberId).toBe('mem-101');
    expect(result.draft.meals.length).toBeGreaterThanOrEqual(4);
    expect(
      result.draft.meals.some((m) => m.foodItems.toLowerCase().includes('yogurt'))
    ).toBe(false);

    const savedAsDraft = await saveAiDietDraftAsPlan(ctx, result.draft, 'DRAFT');
    expect(savedAsDraft.ok && savedAsDraft.plan.status).toBe('DRAFT');

    const savedAsActive = await saveAiDietDraftAsPlan(ctx, result.draft, 'ACTIVE');
    expect(savedAsActive.ok && savedAsActive.plan.status).toBe('ACTIVE');
  }, 10_000);

  it('rejects incomplete profiles, unassigned members, and reports simulated AI errors', async () => {
    const incomplete = await generateAiDietDraft(ctx, {
      memberId: 'mem-104',
      preferences: validPrefs,
    });
    expect(incomplete.ok).toBe(false);
    if (!incomplete.ok) expect(incomplete.code).toBe('PROFILE_INCOMPLETE');

    const unassigned = await generateAiDietDraft(ctx, {
      memberId: 'mem-901',
      preferences: validPrefs,
    });
    expect(unassigned.ok).toBe(false);
    if (!unassigned.ok) expect(unassigned.code).toBe('NOT_ASSIGNED');

    const aiUnavailable = await generateAiDietDraft(
      ctx,
      { memberId: 'mem-101', preferences: validPrefs },
      'AI_UNAVAILABLE'
    );
    expect(aiUnavailable.ok).toBe(false);
    if (!aiUnavailable.ok) expect(aiUnavailable.code).toBe('AI_UNAVAILABLE');

    const quotaExceeded = await generateAiDietDraft(
      ctx,
      { memberId: 'mem-101', preferences: validPrefs },
      'QUOTA_EXCEEDED'
    );
    expect(quotaExceeded.ok).toBe(false);
    if (!quotaExceeded.ok) expect(quotaExceeded.code).toBe('QUOTA_EXCEEDED');

    const invalidOutput = await generateAiDietDraft(
      ctx,
      { memberId: 'mem-101', preferences: validPrefs },
      'INVALID_OUTPUT'
    );
    expect(invalidOutput.ok).toBe(false);
    if (!invalidOutput.ok) expect(invalidOutput.code).toBe('INVALID_OUTPUT');
  }, 20_000);

  it('validates generation preferences', () => {
    const errors = validateDietGenerationPreferences('', {
      goal: '   ',
      dietaryPreferences: 'x'.repeat(305),
      mealsPerDay: 12,
      durationWeeks: 0,
      additionalInstructions: 'y'.repeat(405),
    });
    expect(errors.memberId).toBeTruthy();
    expect(errors.goal).toBeTruthy();
    expect(errors.dietaryPreferences).toBeTruthy();
    expect(errors.mealsPerDay).toBeTruthy();
    expect(errors.durationWeeks).toBeTruthy();
    expect(errors.additionalInstructions).toBeTruthy();
  });

  it('throws instead of silently falling back when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getAiDietGeneratorMembers(ctx)).rejects.toThrow(
      /not connected to a live backend API/i
    );
    await expect(getAiDietMemberContext(ctx, 'mem-101')).rejects.toThrow(
      /not connected to a live backend API/i
    );
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });
});
