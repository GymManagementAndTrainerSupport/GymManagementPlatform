import { randomUUID } from 'node:crypto';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { normalizePhone } from '@/shared/utils/field-rules';
import { normalizeTrainerProfileInput, validateStaffInput } from '../lib/manager-staff-rules';
import {
  createMockManagerStaffData,
  getMockBranchesForGym,
  getOrSeedMockStaff,
  saveMockStaffList,
} from '../mocks/manager-staff.mock';
import type {
  ManagerStaffData,
  SaveStaffInput,
  StaffAccountStatus,
  StaffBranchOption,
  StaffMemberRecord,
  StaffMutationResult,
} from '../types/manager-staff.types';

// Manager Staff & Trainers data-access layer.
// Replace the mock branches below with authenticated backend requests scoped to the
// manager's active gym once staff management APIs are implemented.

export class ManagerStaffUnavailableError extends Error {
  constructor(message = 'Staff & Trainers management is not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerStaffUnavailableError';
  }
}

function resolveBranchNames(branchIds: string[], validBranches: StaffBranchOption[]) {
  const byId = new Map(validBranches.map((branch) => [branch.id, branch.name]));
  const ids = [...new Set(branchIds.filter((id) => byId.has(id)))];
  return {
    branchIds: ids,
    branchNames: ids.map((id) => byId.get(id)!),
  };
}

export async function getManagerStaff(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerStaffData> {
  if (!isMockDataEnabled()) {
    throw new ManagerStaffUnavailableError();
  }

  return createMockManagerStaffData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: context.referenceDate ?? new Date(),
  });
}

export async function createManagerStaff(
  context: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  },
  input: SaveStaffInput
): Promise<StaffMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerStaffUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockStaff(gymId, now);
  const branches = getMockBranchesForGym(gymId);

  const fieldErrors = validateStaffInput(input, existing, branches);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const resolvedBranches = resolveBranchNames(input.branchIds, branches);
  const created: StaffMemberRecord = {
    id: `staff-${randomUUID().slice(0, 8)}`,
    gymId,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalizePhone(input.phone),
    avatarUrl: input.avatarUrl.trim() || null,
    role: input.role,
    branchIds: resolvedBranches.branchIds,
    branchNames: resolvedBranches.branchNames,
    status: input.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: now.toISOString(),
    lastActiveAt: null,
    trainerProfile:
      input.role === 'TRAINER'
        ? {
            ...normalizeTrainerProfileInput(input),
            isPublished: input.status === 'ACTIVE' ? input.isPublished : false,
          }
        : null,
  };

  saveMockStaffList(gymId, [created, ...existing]);

  return { ok: true, staff: created, source: 'mock' };
}

export async function updateManagerStaff(
  context: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  },
  staffId: string,
  input: SaveStaffInput
): Promise<StaffMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerStaffUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockStaff(gymId, now);
  const current = existing.find((item) => item.id === staffId && item.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Staff account not found in your authorized gym scope.' };
  }

  const branches = getMockBranchesForGym(gymId);
  const fieldErrors = validateStaffInput(input, existing, branches, staffId);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const resolvedBranches = resolveBranchNames(input.branchIds, branches);
  const nextStatus: StaffAccountStatus = input.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';

  const updated: StaffMemberRecord = {
    ...current,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalizePhone(input.phone),
    avatarUrl: input.avatarUrl.trim() || null,
    role: input.role,
    branchIds: resolvedBranches.branchIds,
    branchNames: resolvedBranches.branchNames,
    status: nextStatus,
    trainerProfile:
      input.role === 'TRAINER'
        ? {
            ...normalizeTrainerProfileInput(input, current.trainerProfile?.publicSlug),
            isPublished: nextStatus === 'ACTIVE' ? input.isPublished : false,
          }
        : null,
  };

  saveMockStaffList(
    gymId,
    existing.map((item) => (item.id === staffId ? updated : item))
  );

  return { ok: true, staff: updated, source: 'mock' };
}

export async function setManagerStaffStatus(
  context: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  },
  staffId: string,
  nextStatus: StaffAccountStatus
): Promise<StaffMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerStaffUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockStaff(gymId, now);
  const current = existing.find((item) => item.id === staffId && item.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Staff account not found in your authorized gym scope.' };
  }

  const updated: StaffMemberRecord = {
    ...current,
    status: nextStatus,
    // Keep historical profile data intact while hiding inactive trainers from public directory.
    trainerProfile: current.trainerProfile
      ? {
          ...current.trainerProfile,
          isPublished: nextStatus === 'INACTIVE' ? false : current.trainerProfile.isPublished,
        }
      : null,
  };

  saveMockStaffList(
    gymId,
    existing.map((item) => (item.id === staffId ? updated : item))
  );

  return { ok: true, staff: updated, source: 'mock' };
}

export async function setTrainerProfileVisibility(
  context: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  },
  staffId: string,
  isPublished: boolean
): Promise<StaffMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerStaffUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockStaff(gymId, now);
  const current = existing.find((item) => item.id === staffId && item.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Staff account not found in your authorized gym scope.' };
  }

  if (current.role !== 'TRAINER' || !current.trainerProfile) {
    return { ok: false, message: 'Public profile visibility applies only to trainer accounts.' };
  }

  if (isPublished && current.status !== 'ACTIVE') {
    return {
      ok: false,
      message: 'Reactivate this trainer account before publishing their public profile.',
    };
  }

  const updated: StaffMemberRecord = {
    ...current,
    trainerProfile: {
      ...current.trainerProfile,
      isPublished,
    },
  };

  saveMockStaffList(
    gymId,
    existing.map((item) => (item.id === staffId ? updated : item))
  );

  return { ok: true, staff: updated, source: 'mock' };
}
