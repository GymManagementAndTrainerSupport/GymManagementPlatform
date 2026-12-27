'use server';

import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  MESSAGES as GENERATOR_MESSAGES,
  buildAiPayload,
  generateWorkoutDraft,
  getGeneratorContext,
} from './services/ai-generator.service';
import { approveAiDraft, editAiDraft, rejectAiDraft } from './services/ai-drafts.service';
import type {
  GenerateDraftResult,
  GeneratorContext,
  SimulatedOutcome,
  TrainerConstraints,
} from './types/ai-generator.types';
import {
  createWorkoutPlan,
  setWorkoutPlanStatus,
  TrainingPlansUnavailableError,
  updateWorkoutPlan,
} from './services/training-plans.service';
import type {
  PlanFieldErrors,
  WorkoutPlanInput,
  WorkoutPlanStatus,
} from './types/training-plans.types';

// Workout plan changes (server actions). The trainer and gym always come from the session; the
// browser only sends the plan content, which is checked again by the service.

export type PlanActionResult =
  { ok: true; planId: string } | { ok: false; errors?: PlanFieldErrors; message: string };

const str = (value: unknown, max = 500) => (typeof value === 'string' ? value.slice(0, max) : '');
const int = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : NaN;

/** Rebuilds the plan from untrusted input, keeping only known fields. */
function readInput(raw: unknown): WorkoutPlanInput {
  const value = (raw ?? {}) as Record<string, unknown>;
  const rows = Array.isArray(value.exercises) ? value.exercises.slice(0, 100) : [];
  return {
    memberId: str(value.memberId, 64),
    title: str(value.title),
    goal: str(value.goal),
    exercises: rows.map((row) => {
      const r = (row ?? {}) as Record<string, unknown>;
      return {
        day: int(r.day),
        exercise: str(r.exercise),
        sets: int(r.sets),
        reps: str(r.reps, 60),
        restSeconds:
          r.restSeconds === null || r.restSeconds === undefined ? null : int(r.restSeconds),
        notes: typeof r.notes === 'string' ? str(r.notes) : null,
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
  not_found: 'This plan is no longer available.',
  not_editable: 'Archived plans can’t be edited.',
  not_allowed: 'That status change isn’t allowed for this plan.',
} as const;

/**
 * Creates a plan (as a draft, or active), or saves changes to one. `activate` on an existing
 * draft also makes it active after saving.
 */
export async function savePlanAction(args: {
  locale: string;
  planId?: string;
  input: unknown;
  activate: boolean;
}): Promise<PlanActionResult> {
  try {
    const ctx = await context(args.locale);
    const input = readInput(args.input);
    const planId = typeof args.planId === 'string' ? args.planId : undefined;
    const result = planId
      ? await updateWorkoutPlan(ctx, planId, input)
      : await createWorkoutPlan(ctx, input, args.activate ? 'ACTIVE' : 'DRAFT');
    if (!result.ok)
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message: MESSAGES[result.reason],
      };
    if (planId && args.activate && result.plan.status === 'DRAFT') {
      const activated = await setWorkoutPlanStatus(ctx, planId, 'ACTIVE');
      if (!activated.ok) return { ok: false, message: MESSAGES[activated.reason] };
    }
    return { ok: true, planId: result.plan.id };
  } catch (error) {
    if (error instanceof TrainingPlansUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

export async function changePlanStatusAction(args: {
  locale: string;
  planId: string;
  status: WorkoutPlanStatus;
}): Promise<PlanActionResult> {
  try {
    const ctx = await context(args.locale);
    if (args.status !== 'ACTIVE' && args.status !== 'ARCHIVED')
      return { ok: false, message: MESSAGES.not_allowed };
    const result = await setWorkoutPlanStatus(ctx, str(args.planId, 64), args.status);
    if (!result.ok) return { ok: false, message: MESSAGES[result.reason] };
    return { ok: true, planId: result.plan.id };
  } catch (error) {
    if (error instanceof TrainingPlansUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

// AI drafts: only the assigned trainer's explicit approval turns one into a plan (FR-AI-08).

const DRAFT_MESSAGES = {
  invalid: 'Some details need attention.',
  not_found: 'This draft is no longer available.',
  decided: 'This draft has already been approved or rejected.',
  plan_unavailable: 'The plan this change is for can no longer be changed (it may be archived).',
} as const;

export type DraftActionResult =
  | { ok: true; draftId: string; planId: string | null }
  | { ok: false; errors?: PlanFieldErrors; message: string };

async function draftCall(
  rawLocale: unknown,
  run: (ctx: Awaited<ReturnType<typeof context>>) => ReturnType<typeof approveAiDraft>
): Promise<DraftActionResult> {
  try {
    const result = await run(await context(rawLocale));
    if (!result.ok)
      return {
        ok: false,
        errors: result.reason === 'invalid' ? result.errors : undefined,
        message: DRAFT_MESSAGES[result.reason],
      };
    return {
      ok: true,
      draftId: result.draft.id,
      planId: result.plan?.id ?? result.draft.resultPlanId,
    };
  } catch (error) {
    if (error instanceof TrainingPlansUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

export async function saveDraftEditAction(args: {
  locale: string;
  draftId: string;
  input: unknown;
}) {
  const { title, goal, exercises } = readInput(args.input);
  return draftCall(args.locale, (ctx) =>
    editAiDraft(ctx, str(args.draftId, 64), { title, goal, exercises })
  );
}

export async function approveDraftAction(args: {
  locale: string;
  draftId: string;
  activate: boolean;
}) {
  return draftCall(args.locale, (ctx) =>
    approveAiDraft(ctx, str(args.draftId, 64), args.activate === true)
  );
}

export async function rejectDraftAction(args: { locale: string; draftId: string; reason: string }) {
  return draftCall(args.locale, (ctx) =>
    rejectAiDraft(ctx, str(args.draftId, 64), str(args.reason, 300))
  );
}

// AI Workout Plan Generator (FR-AI-07). The browser sends the member id and the constraints only;
// everything else is loaded and sent to the AI on the server.

export type GeneratorContextResult =
  | { ok: true; context: GeneratorContext; samplePayload: ReturnType<typeof buildAiPayload> | null }
  | { ok: false; message: string };

function readConstraints(raw: unknown): TrainerConstraints {
  const value = (raw ?? {}) as Record<string, unknown>;
  const intensity =
    value.intensity === 'LIGHT' || value.intensity === 'HARD' ? value.intensity : 'MODERATE';
  return {
    trainingDays: int(value.trainingDays),
    maxMinutes:
      value.maxMinutes === null || value.maxMinutes === undefined ? null : int(value.maxMinutes),
    intensity,
    focus: str(value.focus, 200),
    avoid: str(value.avoid, 200),
  };
}

export async function loadGeneratorContextAction(args: {
  locale: string;
  memberId: string;
  constraints?: unknown;
}): Promise<GeneratorContextResult> {
  try {
    const ctx = await context(args.locale);
    const generator = await getGeneratorContext(ctx, str(args.memberId, 64));
    if (!generator) return { ok: false, message: GENERATOR_MESSAGES.NOT_ASSIGNED };
    return {
      ok: true,
      context: generator,
      // Development samples only: shows what the backend would send to the AI for this request.
      samplePayload: isMockDataEnabled()
        ? buildAiPayload(generator, readConstraints(args.constraints ?? { trainingDays: 1 }))
        : null,
    };
  } catch (error) {
    if (error instanceof TrainingPlansUnavailableError)
      return { ok: false, message: error.message };
    throw error;
  }
}

export async function generateDraftAction(args: {
  locale: string;
  memberId: string;
  constraints: unknown;
  simulate?: SimulatedOutcome;
}): Promise<GenerateDraftResult> {
  try {
    const ctx = await context(args.locale);
    const allowed: SimulatedOutcome[] = [
      'success',
      'AI_UNAVAILABLE',
      'QUOTA_EXCEEDED',
      'INVALID_OUTPUT',
    ];
    const simulate =
      isMockDataEnabled() && args.simulate && allowed.includes(args.simulate)
        ? args.simulate
        : 'success';
    return await generateWorkoutDraft(
      ctx,
      { memberId: str(args.memberId, 64), constraints: readConstraints(args.constraints) },
      simulate
    );
  } catch (error) {
    if (error instanceof TrainingPlansUnavailableError)
      return { ok: false, code: 'AI_UNAVAILABLE', message: error.message };
    throw error;
  }
}
