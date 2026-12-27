import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import {
  canChangeDietStatus,
  hasDietErrors,
  isDietPlanEditable,
  normalizeDietPlanInput,
  validateDietPlanInput,
} from '../lib/diet-plan-rules';
import { mockDietPlanStore } from '../mocks/diet-plans.mock';
import type {
  DietPlan,
  DietPlanFieldErrors,
  DietPlanInput,
  DietPlanStatus,
  DietPlansData,
  DietTrainerContext,
} from '../types/diet-plans.types';

// Diet Plans data-access layer.
//
// TODO(api): gym_services has no diet plan endpoints, no diet plan model in Prisma and no OpenAPI
// contract. The page expects, scoped by the backend to the signed-in trainer and active gym:
//   GET   /trainer/diet-plans                -> DietPlan[] (own plans, assigned members only)
//   GET   /trainer/diet-plans/{id}           -> DietPlan | 404
//   POST  /trainer/diet-plans                DietPlanInput & { status: 'DRAFT' | 'ACTIVE' }
//   PUT   /trainer/diet-plans/{id}           DietPlanInput (draft or active plans only)
//   PATCH /trainer/diet-plans/{id}/status    { status } (draft -> active/archived, active -> archived)
// The backend must also verify that the member is assigned to the trainer (FR-TRN-03), enforce
// package permissions/usage quotas on any AI diet generation endpoints (separate workflow), and
// never expose unapproved AI drafts as active member diet plans.

export class DietPlansUnavailableError extends Error {
  constructor(message = 'Diet plans are not connected to a live backend API yet.') {
    super(message);
    this.name = 'DietPlansUnavailableError';
  }
}

export type DietPlanSaveResult =
  | { ok: true; plan: DietPlan }
  | { ok: false; reason: 'invalid'; errors: DietPlanFieldErrors }
  | { ok: false; reason: 'not_found' | 'not_editable' | 'not_allowed' };

function requireMocks() {
  if (!isMockDataEnabled()) throw new DietPlansUnavailableError();
}

const storeFor = (ctx: DietTrainerContext) =>
  mockDietPlanStore(ctx.trainerId, ctx.gymId ?? 'mock-gym-a');

const own = (ctx: DietTrainerContext) => (plan: DietPlan) =>
  plan.trainerId === ctx.trainerId && plan.gymId === (ctx.gymId ?? 'mock-gym-a');

async function assignedMembers(ctx: DietTrainerContext) {
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId: ctx.gymId });
  return members.map((m) => ({ id: m.id, fullName: m.fullName, initials: m.initials }));
}

export async function getDietPlans(ctx: DietTrainerContext): Promise<DietPlansData> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const memberIds = new Set(members.map((m) => m.id));
  const plans = storeFor(ctx).plans.filter(
    (plan) => own(ctx)(plan) && memberIds.has(plan.memberId)
  );
  return { plans: structuredClone(plans), members, source: 'mock' };
}

export async function getDietPlan(ctx: DietTrainerContext, planId: string) {
  const data = await getDietPlans(ctx);
  return { plan: data.plans.find((plan) => plan.id === planId) ?? null, members: data.members };
}

/** New diet plans are saved as drafts or activated straight away for assigned members. */
export async function createDietPlan(
  ctx: DietTrainerContext,
  input: DietPlanInput,
  status: Extract<DietPlanStatus, 'DRAFT' | 'ACTIVE'>
): Promise<DietPlanSaveResult> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const errors = validateDietPlanInput(input);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) errors.memberId = 'This member is not assigned to you.';
  if (hasDietErrors(errors) || !member) return { ok: false, reason: 'invalid', errors };

  const store = storeFor(ctx);
  const clean = normalizeDietPlanInput(input);
  const now = new Date().toISOString();
  const id = `dp-${++store.seq}`;
  const plan: DietPlan = {
    id,
    trainerId: ctx.trainerId,
    gymId: ctx.gymId ?? 'mock-gym-a',
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    title: clean.title,
    goal: clean.goal,
    durationWeeks: clean.durationWeeks,
    dailyCalorieTarget: clean.dailyCalorieTarget,
    notes: clean.notes,
    status,
    meals: clean.meals.map((row, index) => ({ ...row, id: `${id}-meal-${index + 1}` })),
    createdAt: now,
    updatedAt: now,
  };
  store.plans.push(plan);
  return { ok: true, plan: structuredClone(plan) };
}

/** Edits keep the plan's status. Archived plans cannot be edited. */
export async function updateDietPlan(
  ctx: DietTrainerContext,
  planId: string,
  input: DietPlanInput
): Promise<DietPlanSaveResult> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const plan = storeFor(ctx).plans.find((p) => p.id === planId && own(ctx)(p));
  if (!plan || !members.some((m) => m.id === plan.memberId))
    return { ok: false, reason: 'not_found' };
  if (!isDietPlanEditable(plan)) return { ok: false, reason: 'not_editable' };

  const errors = validateDietPlanInput(input);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) errors.memberId = 'This member is not assigned to you.';
  if (hasDietErrors(errors) || !member) return { ok: false, reason: 'invalid', errors };

  const clean = normalizeDietPlanInput(input);
  Object.assign(plan, {
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    title: clean.title,
    goal: clean.goal,
    durationWeeks: clean.durationWeeks,
    dailyCalorieTarget: clean.dailyCalorieTarget,
    notes: clean.notes,
    meals: clean.meals.map((row, index) => ({ ...row, id: `${plan.id}-meal-${index + 1}` })),
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, plan: structuredClone(plan) };
}

export async function setDietPlanStatus(
  ctx: DietTrainerContext,
  planId: string,
  status: DietPlanStatus
): Promise<DietPlanSaveResult> {
  requireMocks();
  const members = await assignedMembers(ctx);
  const plan = storeFor(ctx).plans.find((p) => p.id === planId && own(ctx)(p));
  if (!plan || !members.some((m) => m.id === plan.memberId))
    return { ok: false, reason: 'not_found' };
  if (!canChangeDietStatus(plan.status, status)) return { ok: false, reason: 'not_allowed' };
  plan.status = status;
  plan.updatedAt = new Date().toISOString();
  return { ok: true, plan: structuredClone(plan) };
}
