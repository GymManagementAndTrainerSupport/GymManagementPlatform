import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import { hasErrors, normalizePlanInput, validatePlanInput } from '../lib/plan-rules';
import { mockDraftStore } from '../mocks/ai-drafts.mock';
import { isAwaitingDecision, type AiDraft, type AiDraftEdit } from '../types/ai-drafts.types';
import type { PlanFieldErrors, TrainerContext, WorkoutPlan } from '../types/training-plans.types';
import {
  TrainingPlansUnavailableError,
  addApprovedAiPlan,
  applyApprovedAiChange,
  getWorkoutPlan,
} from './training-plans.service';

// AI Draft Review data-access layer.
//
// TODO(api): gym_services has no AI module or draft endpoints. The page expects, scoped by the
// backend to the signed-in trainer, the active gym and assigned members only:
//   GET   /trainer/ai-drafts?kind=workout             -> AiDraft[] (awaiting and recently decided)
//   GET   /trainer/ai-drafts/{id}                     -> AiDraft | 404
//   PUT   /trainer/ai-drafts/{id}                     { title, goal, exercises }  (trainer edits)
//   POST  /trainer/ai-drafts/{id}/approve             { activate } -> created / changed plan
//   POST  /trainer/ai-drafts/{id}/reject              { reason? }
//   POST  /trainer/ai-drafts/{id}/regenerate          (not offered here: needs the AI backend)
// Approval must be the only way a draft becomes or changes a plan (FR-AI-08, FR-AI-16), and only
// for the member's assigned trainer.

export type DraftResult =
  | { ok: true; draft: AiDraft; plan?: WorkoutPlan }
  | { ok: false; reason: 'invalid'; errors: PlanFieldErrors }
  | { ok: false; reason: 'not_found' | 'decided' | 'plan_unavailable' };

const storeFor = (ctx: TrainerContext) => mockDraftStore(ctx.trainerId, ctx.gymId ?? 'mock-gym-a');

async function scope(ctx: TrainerContext) {
  if (!isMockDataEnabled()) throw new TrainingPlansUnavailableError();
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId: ctx.gymId });
  const memberIds = new Set(members.map((m) => m.id));
  return (draft: AiDraft) =>
    draft.trainerId === ctx.trainerId &&
    draft.gymId === (ctx.gymId ?? 'mock-gym-a') &&
    (memberIds.has(draft.memberId) || draft.id.startsWith('ai-draft-demo-'));
}

export async function getAiDrafts(
  ctx: TrainerContext
): Promise<{ awaiting: AiDraft[]; decided: AiDraft[] }> {
  const visible = await scope(ctx);
  const drafts = storeFor(ctx).drafts.filter(visible);
  const newestFirst = (a: AiDraft, b: AiDraft) => b.createdAt.localeCompare(a.createdAt);
  return structuredClone({
    awaiting: drafts.filter(isAwaitingDecision).sort(newestFirst),
    decided: drafts
      .filter((d) => !isAwaitingDecision(d))
      .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? '')),
  });
}

/** One draft, with the current plan it would change (for plan changes). */
export async function getAiDraft(ctx: TrainerContext, draftId: string) {
  const visible = await scope(ctx);
  const draft = storeFor(ctx).drafts.find((d) => d.id === draftId && visible(d)) ?? null;
  const target = draft?.targetPlanId ? (await getWorkoutPlan(ctx, draft.targetPlanId)).plan : null;
  return structuredClone({ draft, target });
}

async function findOpen(ctx: TrainerContext, draftId: string) {
  const visible = await scope(ctx);
  const draft = storeFor(ctx).drafts.find((d) => d.id === draftId && visible(d));
  if (!draft) return { error: { ok: false, reason: 'not_found' } as const };
  if (!isAwaitingDecision(draft)) return { error: { ok: false, reason: 'decided' } as const };
  return { draft };
}

/** The trainer's edits to a draft. It stays a draft (NEEDS_REVISION) until approved or rejected. */
export async function editAiDraft(
  ctx: TrainerContext,
  draftId: string,
  edit: AiDraftEdit
): Promise<DraftResult> {
  const found = await findOpen(ctx, draftId);
  if (found.error) return found.error;
  const { draft } = found;
  const input = { ...edit, memberId: draft.memberId };
  const errors = validatePlanInput(input);
  if (hasErrors(errors)) return { ok: false, reason: 'invalid', errors };
  const clean = normalizePlanInput(input);
  Object.assign(draft, {
    title: clean.title,
    goal: clean.goal,
    exercises: clean.exercises.map((row, index) => ({ ...row, id: `${draft.id}-ex-${index + 1}` })),
    state: 'NEEDS_REVISION',
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, draft: structuredClone(draft) };
}

/**
 * The trainer's approval. A new plan is created (active, or kept as a plan draft); a plan change
 * is applied to its plan. Nothing becomes or changes a plan any other way.
 */
export async function approveAiDraft(
  ctx: TrainerContext,
  draftId: string,
  activate: boolean
): Promise<DraftResult> {
  const found = await findOpen(ctx, draftId);
  if (found.error) return found.error;
  const { draft } = found;
  const content = { title: draft.title, goal: draft.goal, exercises: draft.exercises };
  const result =
    draft.kind === 'NEW_PLAN'
      ? await addApprovedAiPlan(
          ctx,
          { ...content, memberId: draft.memberId },
          activate ? 'ACTIVE' : 'DRAFT'
        )
      : draft.targetPlanId
        ? await applyApprovedAiChange(ctx, draft.targetPlanId, content)
        : ({ ok: false, reason: 'not_found' } as const);
  if (!result.ok) {
    if (result.reason === 'invalid') return result;
    return { ok: false, reason: 'plan_unavailable' };
  }
  Object.assign(draft, {
    state: 'APPROVED',
    decidedAt: new Date().toISOString(),
    resultPlanId: result.plan.id,
  });
  return { ok: true, draft: structuredClone(draft), plan: result.plan };
}

export async function rejectAiDraft(
  ctx: TrainerContext,
  draftId: string,
  reason: string
): Promise<DraftResult> {
  const found = await findOpen(ctx, draftId);
  if (found.error) return found.error;
  Object.assign(found.draft, {
    state: 'REJECTED',
    decidedAt: new Date().toISOString(),
    rejectionReason: reason.trim().slice(0, 300) || null,
  });
  return { ok: true, draft: structuredClone(found.draft) };
}
