import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import {
  hasDietErrors,
  normalizeDietPlanInput,
  validateDietPlanInput,
} from '../lib/diet-plan-rules';
import {
  getSampleDietAiUsage,
  getSampleDietaryPreferences,
  getSampleDietMemberProfile,
  sampleGenerateDiet,
} from '../mocks/ai-diet-generator.mock';
import { createDietPlan, type DietPlanSaveResult } from './diet-plans.service';
import type {
  AiDietMemberContext,
  DietAiPayloadPreview,
  DietGenerationPreferences,
  DietPreferenceErrors,
  GenerateDietDraftRequest,
  GenerateDietDraftResult,
  GeneratedDietDraft,
  SimulatedDietOutcome,
} from '../types/ai-diet-generator.types';
import type {
  DietPlanMemberOption,
  DietPlanStatus,
  DietTrainerContext,
} from '../types/diet-plans.types';

// AI Diet Plan Generator data-access layer.
//
// TODO(api): gym_services and src/shared/lib/api-client.ts do not yet define AI diet generation,
// dietary preference profile, or AI diet draft endpoints. When backend endpoints are ready:
//   GET  /trainer/ai/diet-generator/context?memberId=  -> AiDietMemberContext | 403 NOT_ASSIGNED
//   POST /trainer/ai/diet-drafts                       -> GenerateDietDraftRequest -> GeneratedDietDraft
// Real API calls and development sample data are kept separate so real API failures never silently
// fall back to sample data.

export const AI_DIET_PREF_LIMITS = {
  goal: 120,
  dietaryPreferences: 300,
  additionalInstructions: 400,
  mealsPerDayMin: 1,
  mealsPerDayMax: 8,
  durationWeeksMin: 1,
  durationWeeksMax: 52,
};

export const AI_DIET_MESSAGES: Record<
  Exclude<GenerateDietDraftResult, { ok: true }>['code'],
  string
> = {
  PROFILE_INCOMPLETE:
    'The member’s fitness profile is missing information needed to personalize a draft.',
  NOT_ASSIGNED: 'This member is not assigned to you.',
  AI_UNAVAILABLE:
    'The AI service is unavailable right now. Try again in a few moments, or create the diet plan manually.',
  QUOTA_EXCEEDED:
    'Your gym has used all AI requests included in its package this month. You can still create diet plans manually.',
  INVALID_OUTPUT:
    'The generated diet draft did not pass validation, so nothing was prepared. Try generating again.',
  VALIDATION: 'Check your generation preferences and try again.',
};

const sampleUsageState = () =>
  ((globalThis as { __mockDietAiUsage?: { used: number; limit: number } }).__mockDietAiUsage ??=
    getSampleDietAiUsage());

export class AiDietGeneratorUnavailableError extends Error {
  constructor(message = 'AI diet plan generation is not connected to a live backend API yet.') {
    super(message);
    this.name = 'AiDietGeneratorUnavailableError';
  }
}

export async function getAiDietGeneratorMembers(
  ctx: DietTrainerContext
): Promise<{ members: DietPlanMemberOption[]; source: 'mock' | 'api' }> {
  if (!isMockDataEnabled()) {
    throw new AiDietGeneratorUnavailableError();
  }
  const { members, source } = await getTrainerMembers({
    trainerId: ctx.trainerId,
    gymId: ctx.gymId,
  });
  return {
    members: members.map((m) => ({ id: m.id, fullName: m.fullName, initials: m.initials })),
    source,
  };
}

export async function getAiDietMemberContext(
  ctx: DietTrainerContext,
  memberId: string
): Promise<AiDietMemberContext | null> {
  if (!isMockDataEnabled()) {
    throw new AiDietGeneratorUnavailableError();
  }
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId: ctx.gymId });
  const member = members.find((m) => m.id === memberId);
  if (!member) return null;

  const profile = getSampleDietMemberProfile(member.id);
  const dietaryPreferences = getSampleDietaryPreferences(member.id);
  const missingProfileFields = (['goal', 'experienceLevel'] as const).filter(
    (key) => profile[key] === null
  );

  return structuredClone({
    member: {
      id: member.id,
      fullName: member.fullName,
      branchName: member.branchName,
      memberCode: member.memberCode,
    },
    profile,
    dietaryPreferences,
    missingProfileFields,
    usage: { ...sampleUsageState() },
    source: 'mock',
  });
}

/** What the backend sends to the AI provider (internal id only, no PII such as name/phone/email). */
export function buildDietAiPayload(
  context: AiDietMemberContext,
  preferences: DietGenerationPreferences
): DietAiPayloadPreview {
  return {
    feature: 'diet_plan_generator',
    memberRef: context.member.id,
    fitnessProfile: {
      goal: context.profile.goal,
      experienceLevel: context.profile.experienceLevel,
      availableDays: context.profile.availableDays,
      limitations: context.profile.limitations,
      dietaryPreferences: context.dietaryPreferences,
    },
    trainerPreferences: preferences,
    output:
      'Diet plan draft: title, goal, durationWeeks, dailyCalorieTarget, meals[{ day, mealType, foodItems, portion, calories, proteinGrams, carbsGrams, fatGrams, description }]',
    rules: [
      'Respect dietary restrictions and recorded limitations',
      'No medical advice',
      'Result stays an unsaved draft until trainer review and confirmation',
    ],
  };
}

export function validateDietGenerationPreferences(
  memberId: string,
  preferences: DietGenerationPreferences
): DietPreferenceErrors {
  const errors: DietPreferenceErrors = {};
  if (!memberId) errors.memberId = 'Choose an assigned member first.';

  const goal = preferences.goal.trim();
  if (!goal) errors.goal = 'Enter a fitness or nutrition goal.';
  else if (goal.length > AI_DIET_PREF_LIMITS.goal)
    errors.goal = `Keep goal under ${AI_DIET_PREF_LIMITS.goal} characters.`;

  if (preferences.dietaryPreferences.trim().length > AI_DIET_PREF_LIMITS.dietaryPreferences) {
    errors.dietaryPreferences = `Keep food preferences under ${AI_DIET_PREF_LIMITS.dietaryPreferences} characters.`;
  }

  if (
    !Number.isInteger(preferences.mealsPerDay) ||
    preferences.mealsPerDay < AI_DIET_PREF_LIMITS.mealsPerDayMin ||
    preferences.mealsPerDay > AI_DIET_PREF_LIMITS.mealsPerDayMax
  ) {
    errors.mealsPerDay = `Meals per day must be ${AI_DIET_PREF_LIMITS.mealsPerDayMin}–${AI_DIET_PREF_LIMITS.mealsPerDayMax}.`;
  }

  if (
    preferences.durationWeeks !== null &&
    (!Number.isInteger(preferences.durationWeeks) ||
      preferences.durationWeeks < AI_DIET_PREF_LIMITS.durationWeeksMin ||
      preferences.durationWeeks > AI_DIET_PREF_LIMITS.durationWeeksMax)
  ) {
    errors.durationWeeks = `Duration must be ${AI_DIET_PREF_LIMITS.durationWeeksMin}–${AI_DIET_PREF_LIMITS.durationWeeksMax} weeks.`;
  }

  if (
    preferences.additionalInstructions.trim().length > AI_DIET_PREF_LIMITS.additionalInstructions
  ) {
    errors.additionalInstructions = `Keep additional instructions under ${AI_DIET_PREF_LIMITS.additionalInstructions} characters.`;
  }

  return errors;
}

/**
 * Generates an unsaved AI diet plan draft using development demo data (when enabled). Never
 * persists or assigns the plan automatically—trainer review and confirmation happen afterward.
 */
export async function generateAiDietDraft(
  ctx: DietTrainerContext,
  request: GenerateDietDraftRequest,
  simulate: SimulatedDietOutcome = 'success'
): Promise<GenerateDietDraftResult> {
  if (!isMockDataEnabled()) {
    throw new AiDietGeneratorUnavailableError();
  }

  const context = await getAiDietMemberContext(ctx, request.memberId);
  if (!context) {
    return { ok: false, code: 'NOT_ASSIGNED', message: AI_DIET_MESSAGES.NOT_ASSIGNED };
  }
  if (context.missingProfileFields.length > 0) {
    return {
      ok: false,
      code: 'PROFILE_INCOMPLETE',
      message: AI_DIET_MESSAGES.PROFILE_INCOMPLETE,
    };
  }

  const errors = validateDietGenerationPreferences(request.memberId, request.preferences);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      code: 'VALIDATION',
      message: Object.values(errors)[0] ?? AI_DIET_MESSAGES.VALIDATION,
    };
  }

  const counter = sampleUsageState();
  if (simulate === 'QUOTA_EXCEEDED' || counter.used >= counter.limit) {
    return { ok: false, code: 'QUOTA_EXCEEDED', message: AI_DIET_MESSAGES.QUOTA_EXCEEDED };
  }

  await new Promise((resolve) => setTimeout(resolve, 2500));
  if (simulate === 'AI_UNAVAILABLE') {
    return { ok: false, code: 'AI_UNAVAILABLE', message: AI_DIET_MESSAGES.AI_UNAVAILABLE };
  }
  counter.used += 1;

  const output = sampleGenerateDiet(
    context.profile,
    context.dietaryPreferences,
    request.preferences
  );
  if (simulate === 'INVALID_OUTPUT') output.meals = [];

  const candidate = {
    memberId: context.member.id,
    title: output.title,
    goal: output.goal,
    durationWeeks: output.durationWeeks,
    dailyCalorieTarget: output.dailyCalorieTarget,
    notes: output.notes,
    meals: output.meals,
  };
  if (hasDietErrors(validateDietPlanInput(candidate))) {
    return { ok: false, code: 'INVALID_OUTPUT', message: AI_DIET_MESSAGES.INVALID_OUTPUT };
  }

  const clean = normalizeDietPlanInput(candidate);
  const draft: GeneratedDietDraft = {
    id: `diet-draft-${Date.now().toString(36)}`,
    memberId: context.member.id,
    memberName: context.member.fullName,
    title: clean.title,
    goal: clean.goal,
    durationWeeks: clean.durationWeeks,
    dailyCalorieTarget: clean.dailyCalorieTarget,
    notes: clean.notes,
    meals: clean.meals,
    rationale: output.rationale,
    basedOn: [
      `Fitness profile: ${context.profile.goal}, ${context.profile.experienceLevel?.toLowerCase()} level`,
      ...context.dietaryPreferences.map((pref) => `Member note: ${pref}`),
      ...context.profile.limitations.map((lim) => `Health note: ${lim}`),
      `Preferences: ${request.preferences.mealsPerDay} meals/day${request.preferences.durationWeeks ? ` · ${request.preferences.durationWeeks} weeks` : ''}`,
    ],
    generatedAt: new Date().toISOString(),
    state: 'UNSAVED_AI_DRAFT',
  };

  return { ok: true, draft };
}

/** Saves a trainer-reviewed AI draft only upon explicit confirmation as Draft or Active. */
export async function saveAiDietDraftAsPlan(
  ctx: DietTrainerContext,
  draft: Pick<
    GeneratedDietDraft,
    'memberId' | 'title' | 'goal' | 'durationWeeks' | 'dailyCalorieTarget' | 'notes' | 'meals'
  >,
  status: Extract<DietPlanStatus, 'DRAFT' | 'ACTIVE'>
): Promise<DietPlanSaveResult> {
  return createDietPlan(
    ctx,
    {
      memberId: draft.memberId,
      title: draft.title,
      goal: draft.goal,
      durationWeeks: draft.durationWeeks,
      dailyCalorieTarget: draft.dailyCalorieTarget,
      notes: draft.notes,
      meals: draft.meals,
    },
    status
  );
}
