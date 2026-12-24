'use server';

import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  AI_DIET_MESSAGES,
  AiDietGeneratorUnavailableError,
  buildDietAiPayload,
  generateAiDietDraft,
  getAiDietMemberContext,
} from './services/ai-diet-generator.service';
import {
  DietPlansUnavailableError,
  createDietPlan,
  setDietPlanStatus,
  updateDietPlan,
} from './services/diet-plans.service';
import type {
  AiDietMemberContext,
  DietAiPayloadPreview,
  DietGenerationPreferences,
  GenerateDietDraftResult,
  SimulatedDietOutcome,
} from './types/ai-diet-generator.types';
import type {
  DietMealType,
  DietPlanFieldErrors,
  DietPlanInput,
  DietPlanStatus,
} from './types/diet-plans.types';

// Diet plan changes (server actions). Trainer and gym come from the session; untrusted input
// is rebuilt and checked by the service.

export type DietPlanActionResult =
  | { ok: true; planId: string }
  | { ok: false; errors?: DietPlanFieldErrors; message: string };

const str = (value: unknown, max = 500) => (typeof value === 'string' ? value.slice(0, max) : '');
const nullableStr = (value: unknown, max = 500) =>
  typeof value === 'string' ? value.slice(0, max) : null;
const int = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : NaN;
const nullableInt = (value: unknown) =>
  value === null || value === undefined ? null : int(value);

const MEAL_TYPES: DietMealType[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];
const mealType = (value: unknown): DietMealType =>
  typeof value === 'string' && MEAL_TYPES.includes(value as DietMealType)
    ? (value as DietMealType)
    : 'BREAKFAST';

function readInput(raw: unknown): DietPlanInput {
  const value = (raw ?? {}) as Record<string, unknown>;
  const rows = Array.isArray(value.meals) ? value.meals.slice(0, 100) : [];
  return {
    memberId: str(value.memberId, 64),
    title: str(value.title),
    goal: str(value.goal),
    durationWeeks: nullableInt(value.durationWeeks),
    dailyCalorieTarget: nullableInt(value.dailyCalorieTarget),
    notes: nullableStr(value.notes),
    meals: rows.map((row) => {
      const r = (row ?? {}) as Record<string, unknown>;
      return {
        day: int(r.day),
        mealType: mealType(r.mealType),
        foodItems: str(r.foodItems),
        portion: str(r.portion),
        calories: nullableInt(r.calories),
        proteinGrams: nullableInt(r.proteinGrams),
        carbsGrams: nullableInt(r.carbsGrams),
        fatGrams: nullableInt(r.fatGrams),
        description: nullableStr(r.description),
      };
    }),
  };
}

async function context(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

const MESSAGES = {
  invalid: 'Some details need attention.',
  not_found: 'This diet plan is no longer available.',
  not_editable: 'Archived diet plans cannot be edited.',
  not_allowed: 'That status change is not allowed for this diet plan.',
} as const;

export async function saveDietPlanAction(args: {
  locale: string;
  planId?: string;
  input: unknown;
  activate: boolean;
}): Promise<DietPlanActionResult> {
  try {
    const ctx = await context(args.locale);
    const input = readInput(args.input);
    const planId = typeof args.planId === 'string' ? args.planId : undefined;
    const result = planId
      ? await updateDietPlan(ctx, planId, input)
      : await createDietPlan(ctx, input, args.activate ? 'ACTIVE' : 'DRAFT');
    if (!result.ok) {
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message: MESSAGES[result.reason],
      };
    }
    if (planId && args.activate && result.plan.status === 'DRAFT') {
      const activated = await setDietPlanStatus(ctx, planId, 'ACTIVE');
      if (!activated.ok) return { ok: false, message: MESSAGES[activated.reason] };
    }
    return { ok: true, planId: result.plan.id };
  } catch (error) {
    if (error instanceof DietPlansUnavailableError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function changeDietPlanStatusAction(args: {
  locale: string;
  planId: string;
  status: DietPlanStatus;
}): Promise<DietPlanActionResult> {
  try {
    const ctx = await context(args.locale);
    if (args.status !== 'ACTIVE' && args.status !== 'ARCHIVED') {
      return { ok: false, message: MESSAGES.not_allowed };
    }
    const result = await setDietPlanStatus(ctx, str(args.planId, 64), args.status);
    if (!result.ok) return { ok: false, message: MESSAGES[result.reason] };
    return { ok: true, planId: result.plan.id };
  } catch (error) {
    if (error instanceof DietPlansUnavailableError) return { ok: false, message: error.message };
    throw error;
  }
}

export type DietGeneratorContextResult =
  | { ok: true; context: AiDietMemberContext; samplePayload: DietAiPayloadPreview | null }
  | { ok: false; message: string };

function readPreferences(raw: unknown): DietGenerationPreferences {
  const value = (raw ?? {}) as Record<string, unknown>;
  return {
    goal: str(value.goal, 200),
    dietaryPreferences: str(value.dietaryPreferences, 400),
    mealsPerDay: int(value.mealsPerDay),
    durationWeeks: nullableInt(value.durationWeeks),
    additionalInstructions: str(value.additionalInstructions, 500),
  };
}

export async function loadDietGeneratorContextAction(args: {
  locale: string;
  memberId: string;
  preferences?: unknown;
}): Promise<DietGeneratorContextResult> {
  try {
    const ctx = await context(args.locale);
    const memberContext = await getAiDietMemberContext(ctx, str(args.memberId, 64));
    if (!memberContext) {
      return { ok: false, message: 'This member is not assigned to you.' };
    }
    const samplePayload = isMockDataEnabled()
      ? buildDietAiPayload(
          memberContext,
          readPreferences(
            args.preferences ?? {
              goal: memberContext.profile.goal ?? '',
              dietaryPreferences: '',
              mealsPerDay: 3,
              durationWeeks: 6,
              additionalInstructions: '',
            }
          )
        )
      : null;
    return { ok: true, context: memberContext, samplePayload };
  } catch (error) {
    if (error instanceof AiDietGeneratorUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function generateDietDraftAction(args: {
  locale: string;
  memberId: string;
  preferences: unknown;
  simulate?: SimulatedDietOutcome;
}): Promise<GenerateDietDraftResult> {
  try {
    const ctx = await context(args.locale);
    const allowed: SimulatedDietOutcome[] = [
      'success',
      'AI_UNAVAILABLE',
      'QUOTA_EXCEEDED',
      'INVALID_OUTPUT',
    ];
    const simulate =
      isMockDataEnabled() && args.simulate && allowed.includes(args.simulate)
        ? args.simulate
        : 'success';
    return await generateAiDietDraft(
      ctx,
      {
        memberId: str(args.memberId, 64),
        preferences: readPreferences(args.preferences),
      },
      simulate
    );
  } catch (error) {
    if (error instanceof AiDietGeneratorUnavailableError) {
      return { ok: false, code: 'AI_UNAVAILABLE', message: AI_DIET_MESSAGES.AI_UNAVAILABLE };
    }
    throw error;
  }
}
