import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import { hasErrors, normalizePlanInput, validatePlanInput } from '../lib/plan-rules';
import { addSampleDraft } from '../mocks/ai-drafts.mock';
import {
  SAMPLE_EQUIPMENT,
  SAMPLE_PROFILES,
  SAMPLE_USAGE,
  sampleGenerate,
} from '../mocks/ai-generator.mock';
import type {
  GenerateDraftRequest,
  GenerateDraftResult,
  GeneratorContext,
  SimulatedOutcome,
  TrainerConstraints,
} from '../types/ai-generator.types';
import type { TrainerContext } from '../types/training-plans.types';
import { TrainingPlansUnavailableError } from './training-plans.service';

// AI Workout Plan Generator data-access layer (FR-AI-07).
//
// TODO(api): gym_services has no AI module, fitness profiles or equipment endpoints. Expected,
// scoped by the backend to the signed-in trainer, the active gym and assigned members:
//   GET  /trainer/ai/workout-generator/context?memberId=  -> GeneratorContext (profile, branch
//        equipment, the gym's AI usage); 403 NOT_ASSIGNED
//   POST /trainer/ai/workout-drafts   GenerateDraftRequest { memberId, constraints }
//        -> 201 { draftId }  the validated draft (FR-AI-03), saved as a draft (FR-AI-04), logged
//           (FR-AI-05), counted against the package limit (FR-AI-17)
//        -> 409 PROFILE_INCOMPLETE, 403 NOT_ASSIGNED, 429 QUOTA_EXCEEDED,
//           503 AI_UNAVAILABLE (FR-AI-06), 422 INVALID_OUTPUT (the AI's answer failed validation)
// The backend builds what the AI receives (see `buildAiPayload`): internal ids only, no names,
// phones, emails or member codes (NFR-18), and it alone holds the provider keys (NFR-19).

export const MESSAGES: Record<Exclude<GenerateDraftResult, { ok: true }>['code'], string> = {
  PROFILE_INCOMPLETE: 'The member’s fitness profile is missing information the generator needs.',
  NOT_ASSIGNED: 'This member is not assigned to you.',
  AI_UNAVAILABLE:
    'The AI service is unavailable right now. Try again in a few minutes, or create the plan yourself.',
  QUOTA_EXCEEDED:
    'Your gym has used all AI requests in its package this month. You can still create plans yourself.',
  INVALID_OUTPUT:
    'The AI’s answer didn’t pass validation, so no draft was saved. Try generating again.',
  VALIDATION: 'Check the constraints and try again.',
};

const usage = () =>
  ((globalThis as { __mockAiUsage?: { used: number; limit: number } }).__mockAiUsage ??= {
    ...SAMPLE_USAGE,
  });

async function assignedMember(ctx: TrainerContext, memberId: string) {
  if (!isMockDataEnabled())
    throw new TrainingPlansUnavailableError(
      'The AI generator is not connected to a live backend API yet.'
    );
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId: ctx.gymId });
  return members.find((m) => m.id === memberId) ?? null;
}

/** The inputs the backend would use for this member, for the trainer to check first. */
export async function getGeneratorContext(
  ctx: TrainerContext,
  memberId: string
): Promise<GeneratorContext | null> {
  const member = await assignedMember(ctx, memberId);
  if (!member) return null;
  const profile = SAMPLE_PROFILES[member.id] ?? {
    goal: null,
    experienceLevel: null,
    availableDays: null,
    minutesPerSession: null,
    limitations: [],
    updatedAt: null,
  };
  const missing = (['goal', 'experienceLevel', 'availableDays'] as const).filter(
    (key) => profile[key] === null
  );
  return structuredClone({
    member: { id: member.id, fullName: member.fullName, branchName: member.branchName },
    profile,
    missing,
    equipment: SAMPLE_EQUIPMENT[member.branchName] ?? [],
    usage: usage(),
  });
}

/**
 * What the backend sends to the AI provider for this request: only what the feature needs, with
 * an internal id instead of the member's name, phone, email or code (NFR-18).
 */
export function buildAiPayload(context: GeneratorContext, constraints: TrainerConstraints) {
  return {
    feature: 'workout_plan_generator',
    memberRef: context.member.id,
    fitnessProfile: {
      goal: context.profile.goal,
      experienceLevel: context.profile.experienceLevel,
      availableDays: context.profile.availableDays,
      minutesPerSession: context.profile.minutesPerSession,
      limitations: context.profile.limitations,
    },
    equipment: context.equipment
      .filter((item) => item.status === 'WORKING')
      .map((item) => ({
        category: item.category,
        name: item.name,
        muscleGroups: item.muscleGroups,
      })),
    trainerConstraints: constraints,
    output:
      'Workout plan: title, goal, exercises[{ day, exercise, sets, reps, restSeconds, notes }]',
    rules: [
      'Respect recorded limitations',
      'No medical advice',
      'Result is a draft for trainer review',
    ],
  };
}

export function validateConstraints(
  constraints: TrainerConstraints,
  availableDays: number | null
): string | null {
  if (
    !Number.isInteger(constraints.trainingDays) ||
    constraints.trainingDays < 1 ||
    constraints.trainingDays > 7
  )
    return 'Choose 1–7 training days.';
  if (availableDays !== null && constraints.trainingDays > availableDays)
    return `The member is available ${availableDays} ${availableDays === 1 ? 'day' : 'days'} a week.`;
  if (
    constraints.maxMinutes !== null &&
    (!Number.isInteger(constraints.maxMinutes) ||
      constraints.maxMinutes < 15 ||
      constraints.maxMinutes > 180)
  )
    return 'Session length must be 15–180 minutes.';
  if (!['LIGHT', 'MODERATE', 'HARD'].includes(constraints.intensity)) return 'Choose an intensity.';
  if (constraints.focus.length > 200 || constraints.avoid.length > 200)
    return 'Keep focus and avoid notes under 200 characters.';
  return null;
}

/** Generates a draft and saves it for review. Never a plan: approval happens in AI Draft Review. */
export async function generateWorkoutDraft(
  ctx: TrainerContext,
  request: GenerateDraftRequest,
  simulate: SimulatedOutcome = 'success'
): Promise<GenerateDraftResult> {
  const context = await getGeneratorContext(ctx, request.memberId);
  if (!context) return { ok: false, code: 'NOT_ASSIGNED', message: MESSAGES.NOT_ASSIGNED };
  if (context.missing.length > 0)
    return { ok: false, code: 'PROFILE_INCOMPLETE', message: MESSAGES.PROFILE_INCOMPLETE };
  const invalid = validateConstraints(request.constraints, context.profile.availableDays);
  if (invalid) return { ok: false, code: 'VALIDATION', message: invalid };

  const counter = usage();
  if (simulate === 'QUOTA_EXCEEDED' || counter.used >= counter.limit)
    return { ok: false, code: 'QUOTA_EXCEEDED', message: MESSAGES.QUOTA_EXCEEDED };
  // The sample "AI" takes a moment, like a real model call.
  await new Promise((resolve) => setTimeout(resolve, 2500));
  if (simulate === 'AI_UNAVAILABLE')
    return { ok: false, code: 'AI_UNAVAILABLE', message: MESSAGES.AI_UNAVAILABLE };
  counter.used += 1;

  const output = sampleGenerate(context.profile, context.equipment, request.constraints);
  if (simulate === 'INVALID_OUTPUT') output.exercises = [];
  // FR-AI-03: the structured output is validated before it's saved.
  const checked = { ...output, memberId: context.member.id };
  if (hasErrors(validatePlanInput(checked)))
    return { ok: false, code: 'INVALID_OUTPUT', message: MESSAGES.INVALID_OUTPUT };

  const clean = normalizePlanInput(checked);
  const now = new Date().toISOString();
  const id = `draft-gen-${Date.now().toString(36)}`;
  addSampleDraft(ctx.trainerId, ctx.gymId ?? 'mock-gym-a', {
    id,
    trainerId: ctx.trainerId,
    gymId: ctx.gymId ?? 'mock-gym-a',
    kind: 'NEW_PLAN',
    memberId: context.member.id,
    memberName: context.member.fullName,
    title: clean.title,
    goal: clean.goal,
    rationale: output.rationale,
    basedOn: [
      `Fitness profile: ${context.profile.goal}, ${context.profile.experienceLevel?.toLowerCase()}, ${context.profile.availableDays} available days`,
      ...context.profile.limitations.map((l) => `Recorded limitation: ${l}`),
      `Branch equipment: ${context.equipment.filter((e) => e.status === 'WORKING').length} working items at ${context.member.branchName}`,
      `Your constraints: ${request.constraints.trainingDays} days, ${request.constraints.intensity.toLowerCase()} intensity`,
    ],
    targetPlanId: null,
    exercises: clean.exercises.map((row, index) => ({ ...row, id: `${id}-ex-${index + 1}` })),
    state: 'PENDING_REVIEW',
    createdAt: now,
    updatedAt: now,
    decidedAt: null,
    rejectionReason: null,
    resultPlanId: null,
  });
  return { ok: true, draftId: id };
}
