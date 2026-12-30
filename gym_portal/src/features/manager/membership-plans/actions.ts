'use server';

import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  MembershipPlansUnavailableError,
  createFeatureTemplate,
  createMembershipPlan,
  deleteFeatureTemplate,
  deleteMembershipPlan,
  duplicateFeatureTemplate,
  duplicateMembershipPlan,
  setMembershipPlanStatus,
  updateFeatureTemplate,
  updateMembershipPlan,
} from './services/membership-plans.service';
import type {
  PlanDeleteResult,
  PlanMutationResult,
  PlanStatus,
  SavePlanInput,
  SaveTemplateInput,
  TemplateDeleteResult,
  TemplateMutationResult,
} from './types/membership-plans.types';

function errMsg(error: unknown, fallback: string) {
  return error instanceof MembershipPlansUnavailableError ? error.message : fallback;
}

export async function createMembershipPlanAction(
  locale: Locale,
  input: SavePlanInput
): Promise<PlanMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await createMembershipPlan({ gymId: session.gym?.id }, input);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to create membership plan right now.') };
  }
}

export async function updateMembershipPlanAction(
  locale: Locale,
  planId: string,
  input: SavePlanInput
): Promise<PlanMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await updateMembershipPlan({ gymId: session.gym?.id }, planId, input);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update membership plan right now.') };
  }
}

export async function duplicateMembershipPlanAction(
  locale: Locale,
  planId: string
): Promise<PlanMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await duplicateMembershipPlan({ gymId: session.gym?.id }, planId);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to duplicate membership plan right now.') };
  }
}

export async function setMembershipPlanStatusAction(
  locale: Locale,
  planId: string,
  nextStatus: PlanStatus
): Promise<PlanMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await setMembershipPlanStatus({ gymId: session.gym?.id }, planId, nextStatus);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update plan status right now.') };
  }
}

export async function deleteMembershipPlanAction(
  locale: Locale,
  planId: string
): Promise<PlanDeleteResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await deleteMembershipPlan({ gymId: session.gym?.id }, planId);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to delete membership plan right now.') };
  }
}

export async function createFeatureTemplateAction(
  locale: Locale,
  input: SaveTemplateInput
): Promise<TemplateMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await createFeatureTemplate({ gymId: session.gym?.id }, input);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to create feature template right now.') };
  }
}

export async function updateFeatureTemplateAction(
  locale: Locale,
  templateId: string,
  input: SaveTemplateInput
): Promise<TemplateMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await updateFeatureTemplate({ gymId: session.gym?.id }, templateId, input);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update feature template right now.') };
  }
}

export async function duplicateFeatureTemplateAction(
  locale: Locale,
  templateId: string
): Promise<TemplateMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await duplicateFeatureTemplate({ gymId: session.gym?.id }, templateId);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to duplicate feature template right now.') };
  }
}

export async function deleteFeatureTemplateAction(
  locale: Locale,
  templateId: string
): Promise<TemplateDeleteResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await deleteFeatureTemplate({ gymId: session.gym?.id }, templateId);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to delete feature template right now.') };
  }
}
