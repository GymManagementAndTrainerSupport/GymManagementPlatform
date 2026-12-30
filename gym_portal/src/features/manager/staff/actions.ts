'use server';

import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  ManagerStaffUnavailableError,
  createManagerStaff,
  setManagerStaffStatus,
  setTrainerProfileVisibility,
  updateManagerStaff,
} from './services/manager-staff.service';
import type {
  SaveStaffInput,
  StaffAccountStatus,
  StaffMutationResult,
} from './types/manager-staff.types';

function handleActionError(error: unknown, fallback: string): StaffMutationResult {
  return {
    ok: false,
    message: error instanceof ManagerStaffUnavailableError ? error.message : fallback,
  };
}

export async function createManagerStaffAction(
  locale: Locale,
  input: SaveStaffInput
): Promise<StaffMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await createManagerStaff({ gymId: session.gym?.id, gymName: session.gym?.name }, input);
  } catch (error) {
    return handleActionError(error, 'Unable to add staff account right now. Please try again.');
  }
}

export async function updateManagerStaffAction(
  locale: Locale,
  staffId: string,
  input: SaveStaffInput
): Promise<StaffMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await updateManagerStaff(
      { gymId: session.gym?.id, gymName: session.gym?.name },
      staffId,
      input
    );
  } catch (error) {
    return handleActionError(error, 'Unable to update staff account right now. Please try again.');
  }
}

export async function setManagerStaffStatusAction(
  locale: Locale,
  staffId: string,
  nextStatus: StaffAccountStatus
): Promise<StaffMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await setManagerStaffStatus(
      { gymId: session.gym?.id, gymName: session.gym?.name },
      staffId,
      nextStatus
    );
  } catch (error) {
    return handleActionError(error, 'Unable to update account status right now. Please try again.');
  }
}

export async function setTrainerProfileVisibilityAction(
  locale: Locale,
  staffId: string,
  isPublished: boolean
): Promise<StaffMutationResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await setTrainerProfileVisibility(
      { gymId: session.gym?.id, gymName: session.gym?.name },
      staffId,
      isPublished
    );
  } catch (error) {
    return handleActionError(
      error,
      'Unable to update trainer public profile visibility right now.'
    );
  }
}
