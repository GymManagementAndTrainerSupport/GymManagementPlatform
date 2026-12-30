'use server';

import { requirePortalSession } from '@/features/auth';
import type { OpeningHours } from '@/features/gym-directory';
import type { Locale } from '@/shared/i18n/config';
import {
  ManagerBranchesUnavailableError,
  createManagerBranch,
  saveBranchFacilities,
  saveBranchOpeningHours,
  setManagerBranchStatus,
  updateManagerBranch,
} from './services/manager-branches.service';
import type {
  BranchMutationResult,
  ManagerBranchStatus,
  SaveBranchInput,
  SaveFacilityInput,
} from './types/manager-branches.types';

function errMsg(error: unknown, fallback: string) {
  return error instanceof ManagerBranchesUnavailableError ? error.message : fallback;
}

export async function createManagerBranchAction(
  locale: Locale,
  input: SaveBranchInput
): Promise<BranchMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await createManagerBranch({ gymId: session.gym?.id }, input);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to create branch right now.') };
  }
}

export async function updateManagerBranchAction(
  locale: Locale,
  branchId: string,
  input: SaveBranchInput
): Promise<BranchMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await updateManagerBranch({ gymId: session.gym?.id }, branchId, input);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update branch right now.') };
  }
}

export async function setManagerBranchStatusAction(
  locale: Locale,
  branchId: string,
  nextStatus: ManagerBranchStatus
): Promise<BranchMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await setManagerBranchStatus({ gymId: session.gym?.id }, branchId, nextStatus);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update branch status right now.') };
  }
}

export async function saveBranchFacilitiesAction(
  locale: Locale,
  branchId: string,
  facilities: SaveFacilityInput[]
): Promise<BranchMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await saveBranchFacilities({ gymId: session.gym?.id }, branchId, facilities);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update branch facilities right now.') };
  }
}

export async function saveBranchOpeningHoursAction(
  locale: Locale,
  branchId: string,
  openingHours: OpeningHours
): Promise<BranchMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await saveBranchOpeningHours({ gymId: session.gym?.id }, branchId, openingHours);
  } catch (error) {
    return { ok: false, message: errMsg(error, 'Unable to update opening hours right now.') };
  }
}
