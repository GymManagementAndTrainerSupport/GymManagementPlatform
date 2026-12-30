import { randomUUID } from 'node:crypto';
import { getMockBranchesForGym } from '@/features/manager/staff/mocks/manager-staff.mock';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  makeFeatureId,
  sanitizeFeatures,
  validatePlanInput,
  validateTemplateInput,
} from '../lib/membership-plans-rules';
import {
  createMockMembershipPlansData,
  getOrSeedMockPlans,
  getOrSeedMockTemplates,
  saveMockPlans,
  saveMockTemplates,
} from '../mocks/membership-plans.mock';
import type {
  FeatureTemplateRecord,
  ManagerMembershipPlansData,
  MembershipPlanRecord,
  PlanBranchOption,
  PlanDeleteResult,
  PlanMutationResult,
  PlanStatus,
  SavePlanInput,
  SaveTemplateInput,
  TemplateDeleteResult,
  TemplateMutationResult,
} from '../types/membership-plans.types';

// Manager Membership Plans & Feature Templates data-access layer.
// Replace mock branches with authenticated backend APIs scoped to the active gym once ready.

export class MembershipPlansUnavailableError extends Error {
  constructor(message = 'Membership Plans management is not connected to a live backend API yet.') {
    super(message);
    this.name = 'MembershipPlansUnavailableError';
  }
}

function resolveBranches(
  allBranches: boolean,
  branchIds: string[],
  validBranches: PlanBranchOption[]
) {
  if (allBranches) {
    return {
      allBranches: true,
      branchIds: validBranches.map((branch) => branch.id),
      branchNames: validBranches.map((branch) => branch.name),
    };
  }
  const byId = new Map(validBranches.map((branch) => [branch.id, branch.name]));
  const ids = [...new Set(branchIds.filter((id) => byId.has(id)))];
  return {
    allBranches: false,
    branchIds: ids,
    branchNames: ids.map((id) => byId.get(id)!),
  };
}

function nextUniqueName(baseName: string, existingNames: Set<string>): string {
  const candidate = `${baseName} (Copy)`;
  if (!existingNames.has(candidate.toLowerCase())) return candidate;
  let n = 2;
  while (existingNames.has(`${baseName} (Copy ${n})`.toLowerCase())) {
    n += 1;
  }
  return `${baseName} (Copy ${n})`;
}

export async function getManagerMembershipPlansData(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerMembershipPlansData> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  return createMockMembershipPlansData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: context.referenceDate ?? new Date(),
  });
}

export async function createMembershipPlan(
  context: { gymId?: string; referenceDate?: Date },
  input: SavePlanInput
): Promise<PlanMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockPlans(gymId, now);
  const branches = getMockBranchesForGym(gymId);

  const fieldErrors = validatePlanInput(input, existing, branches);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const resolved = resolveBranches(input.allBranches, input.branchIds, branches);
  const created: MembershipPlanRecord = {
    id: `plan-${randomUUID().slice(0, 8)}`,
    gymId,
    name: input.name.trim(),
    description: input.description.trim() || null,
    price: Number(input.price),
    currency: 'ETB',
    durationValue: Number(input.durationValue),
    durationUnit: input.durationUnit,
    allBranches: resolved.allBranches,
    branchIds: resolved.branchIds,
    branchNames: resolved.branchNames,
    status: input.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    features: sanitizeFeatures(input.features).map((f) => ({ ...f, id: makeFeatureId('pf') })),
    appliedTemplateName: input.appliedTemplateName?.trim() || null,
    hasHistoricalRecords: false,
    activeMembersCount: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  saveMockPlans(gymId, [created, ...existing]);
  return { ok: true, plan: created, source: 'mock' };
}

export async function updateMembershipPlan(
  context: { gymId?: string; referenceDate?: Date },
  planId: string,
  input: SavePlanInput
): Promise<PlanMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockPlans(gymId, now);
  const current = existing.find((plan) => plan.id === planId && plan.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Membership plan not found in your authorized gym scope.' };
  }

  const branches = getMockBranchesForGym(gymId);
  const fieldErrors = validatePlanInput(input, existing, branches, planId);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const resolved = resolveBranches(input.allBranches, input.branchIds, branches);
  const updated: MembershipPlanRecord = {
    ...current,
    name: input.name.trim(),
    description: input.description.trim() || null,
    price: Number(input.price),
    durationValue: Number(input.durationValue),
    durationUnit: input.durationUnit,
    allBranches: resolved.allBranches,
    branchIds: resolved.branchIds,
    branchNames: resolved.branchNames,
    status: input.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    features: sanitizeFeatures(input.features),
    appliedTemplateName: input.appliedTemplateName?.trim() || null,
    updatedAt: now.toISOString(),
  };

  saveMockPlans(
    gymId,
    existing.map((plan) => (plan.id === planId ? updated : plan))
  );
  return { ok: true, plan: updated, source: 'mock' };
}

export async function duplicateMembershipPlan(
  context: { gymId?: string; referenceDate?: Date },
  planId: string
): Promise<PlanMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockPlans(gymId, now);
  const source = existing.find((plan) => plan.id === planId && plan.gymId === gymId);
  if (!source) {
    return { ok: false, message: 'Membership plan not found in your authorized gym scope.' };
  }

  const existingNames = new Set(existing.map((p) => p.name.toLowerCase()));
  const copy: MembershipPlanRecord = {
    ...source,
    id: `plan-${randomUUID().slice(0, 8)}`,
    name: nextUniqueName(source.name, existingNames),
    status: 'INACTIVE',
    features: source.features.map((f) => ({ ...f, id: makeFeatureId('pf') })),
    hasHistoricalRecords: false,
    activeMembersCount: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  saveMockPlans(gymId, [copy, ...existing]);
  return { ok: true, plan: copy, source: 'mock' };
}

export async function setMembershipPlanStatus(
  context: { gymId?: string; referenceDate?: Date },
  planId: string,
  nextStatus: PlanStatus
): Promise<PlanMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockPlans(gymId, now);
  const current = existing.find((plan) => plan.id === planId && plan.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Membership plan not found in your authorized gym scope.' };
  }

  const updated: MembershipPlanRecord = {
    ...current,
    status: nextStatus,
    updatedAt: now.toISOString(),
  };

  saveMockPlans(
    gymId,
    existing.map((plan) => (plan.id === planId ? updated : plan))
  );
  return { ok: true, plan: updated, source: 'mock' };
}

export async function deleteMembershipPlan(
  context: { gymId?: string; referenceDate?: Date },
  planId: string
): Promise<PlanDeleteResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockPlans(gymId, now);
  const target = existing.find((plan) => plan.id === planId && plan.gymId === gymId);
  if (!target) {
    return { ok: false, message: 'Membership plan not found in your authorized gym scope.' };
  }

  if (target.hasHistoricalRecords || target.activeMembersCount > 0) {
    return {
      ok: false,
      message:
        'This plan has existing memberships or payment history and cannot be deleted. Deactivate it instead.',
    };
  }

  saveMockPlans(
    gymId,
    existing.filter((plan) => plan.id !== planId)
  );
  return { ok: true, deletedId: planId, source: 'mock' };
}

export async function createFeatureTemplate(
  context: { gymId?: string; referenceDate?: Date },
  input: SaveTemplateInput
): Promise<TemplateMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockTemplates(gymId, now);

  const fieldErrors = validateTemplateInput(input, existing);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const created: FeatureTemplateRecord = {
    id: `tpl-${randomUUID().slice(0, 8)}`,
    gymId,
    name: input.name.trim(),
    description: input.description.trim() || null,
    features: sanitizeFeatures(input.features).map((f) => ({ ...f, id: makeFeatureId('tf') })),
    updatedAt: now.toISOString(),
  };

  saveMockTemplates(gymId, [created, ...existing]);
  return { ok: true, template: created, source: 'mock' };
}

export async function updateFeatureTemplate(
  context: { gymId?: string; referenceDate?: Date },
  templateId: string,
  input: SaveTemplateInput
): Promise<TemplateMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockTemplates(gymId, now);
  const current = existing.find((tpl) => tpl.id === templateId && tpl.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Feature template not found in your authorized gym scope.' };
  }

  const fieldErrors = validateTemplateInput(input, existing, templateId);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  // Editing a saved template intentionally does NOT modify existing plans that copied it.
  const updated: FeatureTemplateRecord = {
    ...current,
    name: input.name.trim(),
    description: input.description.trim() || null,
    features: sanitizeFeatures(input.features),
    updatedAt: now.toISOString(),
  };

  saveMockTemplates(
    gymId,
    existing.map((tpl) => (tpl.id === templateId ? updated : tpl))
  );
  return { ok: true, template: updated, source: 'mock' };
}

export async function duplicateFeatureTemplate(
  context: { gymId?: string; referenceDate?: Date },
  templateId: string
): Promise<TemplateMutationResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockTemplates(gymId, now);
  const source = existing.find((tpl) => tpl.id === templateId && tpl.gymId === gymId);
  if (!source) {
    return { ok: false, message: 'Feature template not found in your authorized gym scope.' };
  }

  const existingNames = new Set(existing.map((tpl) => tpl.name.toLowerCase()));
  const copy: FeatureTemplateRecord = {
    ...source,
    id: `tpl-${randomUUID().slice(0, 8)}`,
    name: nextUniqueName(source.name, existingNames),
    features: source.features.map((f) => ({ ...f, id: makeFeatureId('tf') })),
    updatedAt: now.toISOString(),
  };

  saveMockTemplates(gymId, [copy, ...existing]);
  return { ok: true, template: copy, source: 'mock' };
}

export async function deleteFeatureTemplate(
  context: { gymId?: string; referenceDate?: Date },
  templateId: string
): Promise<TemplateDeleteResult> {
  if (!isMockDataEnabled()) {
    throw new MembershipPlansUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockTemplates(gymId, now);
  const target = existing.find((tpl) => tpl.id === templateId && tpl.gymId === gymId);
  if (!target) {
    return { ok: false, message: 'Feature template not found in your authorized gym scope.' };
  }

  // Deleting a template never affects plans that previously copied its features.
  saveMockTemplates(
    gymId,
    existing.filter((tpl) => tpl.id !== templateId)
  );
  return { ok: true, deletedId: templateId, source: 'mock' };
}
