import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import {
  canChangeStatus,
  hasErrors,
  isEditable,
  normalizePlanInput,
  validatePlanInput,
} from '../lib/plan-rules';
import { mockDraftStore } from '../mocks/ai-drafts.mock';
import { mockPlanStore } from '../mocks/training-plans.mock';
import { isAwaitingDecision } from '../types/ai-drafts.types';
import type {
  PlanFieldErrors,
  TrainerContext,
  TrainingPlansData,
  WorkoutPlan,
  WorkoutPlanInput,
  WorkoutPlanStatus,
} from '../types/training-plans.types';

// Training Plans data-access layer.
//
// TODO(api): gym_services has no workout plan endpoints, no plan model in Prisma and no OpenAPI
// contract. The page expects, scoped by the backend to the signed-in trainer and active gym:
//   GET   /trainer/workout-plans                      -> WorkoutPlan[] (own plans, assigned members only)
//   GET   /trainer/workout-plans/{id}                 -> WorkoutPlan | 404
//   POST  /trainer/workout-plans                      WorkoutPlanInput & { status: 'DRAFT'|'ACTIVE' }
//   PUT   /trainer/workout-plans/{id}                 WorkoutPlanInput (draft or active plans only)
//   PATCH /trainer/workout-plans/{id}/status          { status } (draft -> active/archived, active -> archived)
//   GET   /trainer/ai-drafts?kind=workout&status=pending -> count of drafts awaiting review (FR-AI-08)
// The backend must also check that the member is assigned to the trainer (FR-TRN-03) and that a
// plan never becomes active from an AI draft without the trainer's approval (FR-AI-08).

export class TrainingPlansUnavailableError extends Error {
  constructor(message = 'Workout plans are not connected to a live backend API yet.') {
    super(message);
    this.name = 'TrainingPlansUnavailableError';
  }
}

export type SaveResult =
  | { ok: true; plan: WorkoutPlan }
  | { ok: false; reason: 'invalid'; errors: PlanFieldErrors }
  | { ok: false; reason: 'not_found' | 'not_editable' | 'not_allowed' };

function requireMocks() {
  if (!isMockDataEnabled()) throw new TrainingPlansUnavailableError();
}

const storeFor = (ctx: TrainerContext) => mockPlanStore(ctx.trainerId, ctx.gymId ?? 'mock-gym-a');
const own = (ctx: TrainerContext) => (plan: WorkoutPlan) =>
  plan.trainerId === ctx.trainerId && plan.gymId === (ctx.gymId ?? 'mock-gym-a');

async function assignedMembers(ctx: TrainerContext) {
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId: ctx.gymId });
  return members.map((m) => ({ id: m.id, fullName: m.fullName, initials: m.initials }));
}

export async function getTrainingPlans(ctx: TrainerContext): Promise<TrainingPlansData> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const memberIds = new Set(members.map((m) => m.id));
  const plans = storeFor(ctx).plans.filter(
    (plan) => own(ctx)(plan) && (memberIds.has(plan.memberId) || plan.id.startsWith('wplan-demo-'))
  );
  const awaitingDrafts = mockDraftStore(ctx.trainerId, ctx.gymId ?? 'mock-gym-a').drafts.filter(
    (draft) =>
      draft.trainerId === ctx.trainerId &&
      isAwaitingDecision(draft) &&
      (memberIds.has(draft.memberId) || draft.id.startsWith('ai-draft-demo-'))
  );
  return {
    plans: structuredClone(plans),
    members,
    pendingAiDrafts: awaitingDrafts.length,
    pendingDraftLinks: awaitingDrafts.map((draft) => ({
      id: draft.id,
      kind: draft.kind,
      title: draft.title,
      memberId: draft.memberId,
      memberName: draft.memberName,
      targetPlanId: draft.targetPlanId,
    })),
    source: 'mock',
  };
}

export async function getWorkoutPlan(ctx: TrainerContext, planId: string) {
  const data = await getTrainingPlans(ctx);
  return { plan: data.plans.find((plan) => plan.id === planId) ?? null, members: data.members };
}

/** New plans are saved as drafts or activated straight away; trainer-written only. */
export async function createWorkoutPlan(
  ctx: TrainerContext,
  input: WorkoutPlanInput,
  status: Extract<WorkoutPlanStatus, 'DRAFT' | 'ACTIVE'>
): Promise<SaveResult> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const errors = validatePlanInput(input);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) errors.memberId = 'This member is not assigned to you.';
  if (hasErrors(errors) || !member) return { ok: false, reason: 'invalid', errors };

  const store = storeFor(ctx);
  const clean = normalizePlanInput(input);
  const now = new Date().toISOString();
  const id = `wp-${++store.seq}`;
  const plan: WorkoutPlan = {
    id,
    trainerId: ctx.trainerId,
    gymId: ctx.gymId ?? 'mock-gym-a',
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    title: clean.title,
    goal: clean.goal,
    status,
    origin: 'TRAINER',
    exercises: clean.exercises.map((row, index) => ({ ...row, id: `${id}-ex-${index + 1}` })),
    createdAt: now,
    updatedAt: now,
  };
  store.plans.push(plan);
  return { ok: true, plan: structuredClone(plan) };
}

/** Edits keep the plan's status and origin. Archived plans can't be edited. */
export async function updateWorkoutPlan(
  ctx: TrainerContext,
  planId: string,
  input: WorkoutPlanInput
): Promise<SaveResult> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const plan = storeFor(ctx).plans.find((p) => p.id === planId && own(ctx)(p));
  const isMemberDemoPlan = Boolean(plan?.id.startsWith('wplan-demo-'));
  if (!plan || (!isMemberDemoPlan && !members.some((m) => m.id === plan.memberId)))
    return { ok: false, reason: 'not_found' };
  if (!isEditable(plan)) return { ok: false, reason: 'not_editable' };
  const errors = validatePlanInput(input);
  const member =
    members.find((m) => m.id === input.memberId) ??
    (isMemberDemoPlan && input.memberId === plan.memberId
      ? { id: plan.memberId, fullName: plan.memberName, initials: plan.memberInitials }
      : null);
  if (!member && !errors.memberId) errors.memberId = 'This member is not assigned to you.';
  if (hasErrors(errors) || !member) return { ok: false, reason: 'invalid', errors };

  const clean = normalizePlanInput(input);
  Object.assign(plan, {
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    title: clean.title,
    goal: clean.goal,
    exercises: clean.exercises.map((row, index) => ({ ...row, id: `${plan.id}-ex-${index + 1}` })),
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, plan: structuredClone(plan) };
}

export async function setWorkoutPlanStatus(
  ctx: TrainerContext,
  planId: string,
  status: WorkoutPlanStatus
): Promise<SaveResult> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const plan = storeFor(ctx).plans.find((p) => p.id === planId && own(ctx)(p));
  if (
    !plan ||
    (!plan.id.startsWith('wplan-demo-') && !members.some((m) => m.id === plan.memberId))
  )
    return { ok: false, reason: 'not_found' };
  if (!canChangeStatus(plan.status, status)) return { ok: false, reason: 'not_allowed' };
  plan.status = status;
  plan.updatedAt = new Date().toISOString();
  return { ok: true, plan: structuredClone(plan) };
}

// Used only by AI draft approval (ai-drafts.service.ts): the trainer approved the draft, so it
// becomes a plan or changes one (FR-AI-08, FR-AI-16).

/** A new plan from an approved AI draft, marked as such. */
export async function addApprovedAiPlan(
  ctx: TrainerContext,
  input: WorkoutPlanInput,
  status: Extract<WorkoutPlanStatus, 'DRAFT' | 'ACTIVE'>
): Promise<SaveResult> {
  const result = await createWorkoutPlan(ctx, input, status);
  if (!result.ok) return result;
  const stored = storeFor(ctx).plans.find((p) => p.id === result.plan.id);
  if (stored) stored.origin = 'AI_APPROVED';
  return { ok: true, plan: { ...result.plan, origin: 'AI_APPROVED' } };
}

/** An approved AI plan change: new title, goal and exercises; status and member stay. */
export async function applyApprovedAiChange(
  ctx: TrainerContext,
  planId: string,
  input: Omit<WorkoutPlanInput, 'memberId'>
): Promise<SaveResult> {
  const plan = storeFor(ctx).plans.find((p) => p.id === planId && own(ctx)(p));
  if (!plan) return { ok: false, reason: 'not_found' };
  return updateWorkoutPlan(ctx, planId, { ...input, memberId: plan.memberId });
}
