import { randomUUID } from 'node:crypto';
import type { OpeningHours } from '@/features/gym-directory';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { normalizePhone } from '@/shared/utils/field-rules';
import {
  canAddAnotherBranch,
  draftToOpeningHours,
  makeBranchItemId,
  sanitizeFacilities,
  validateBranchInput,
} from '../lib/manager-branches-rules';
import {
  createMockManagerBranchesData,
  getOrSeedMockBranches,
  getPackageLimitForGym,
  saveMockBranches,
} from '../mocks/manager-branches.mock';
import type {
  BranchMutationResult,
  ManagerBranchRecord,
  ManagerBranchStatus,
  ManagerBranchesData,
  SaveBranchInput,
  SaveFacilityInput,
} from '../types/manager-branches.types';

// Manager Branches & Facilities data-access layer.
// Replace mock branches with authenticated backend APIs scoped to the active gym once ready.

export class ManagerBranchesUnavailableError extends Error {
  constructor(
    message = 'Branches & Facilities management is not connected to a live backend API yet.'
  ) {
    super(message);
    this.name = 'ManagerBranchesUnavailableError';
  }
}

function sanitizePhotos(photoUrls: string[]) {
  return photoUrls
    .map((url) => url.trim())
    .filter((url) => url.length > 0)
    .slice(0, 6)
    .map((url) => ({
      id: makeBranchItemId('photo'),
      url,
      caption: null,
    }));
}

export async function getManagerBranchesData(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerBranchesData> {
  if (!isMockDataEnabled()) {
    throw new ManagerBranchesUnavailableError();
  }

  return createMockManagerBranchesData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: context.referenceDate ?? new Date(),
  });
}

export async function createManagerBranch(
  context: { gymId?: string; referenceDate?: Date },
  input: SaveBranchInput
): Promise<BranchMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerBranchesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockBranches(gymId, now);
  const limit = getPackageLimitForGym(gymId, existing.length);

  if (!canAddAnotherBranch(limit)) {
    return {
      ok: false,
      limitReached: true,
      message: `Branch limit reached (${limit.currentBranchesCount} of ${limit.maxBranches} branches on ${limit.packageName}). Ask the Owner to upgrade the Platform Subscription Package to add another branch.`,
    };
  }

  const fieldErrors = validateBranchInput(input, existing);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const created: ManagerBranchRecord = {
    id: `branch-${randomUUID().slice(0, 8)}`,
    gymId,
    name: input.name.trim(),
    description: input.description.trim() || null,
    address: input.address.trim(),
    locationLabel: input.locationLabel.trim(),
    phone: normalizePhone(input.phone),
    email: input.email.trim().toLowerCase() || null,
    status: input.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    openingHours: draftToOpeningHours(input.weeklyHours, input.timeZone || 'Africa/Addis_Ababa'),
    facilities: sanitizeFacilities(input.facilities).map((fac) => ({
      ...fac,
      id: makeBranchItemId('fac'),
    })),
    photos: sanitizePhotos(input.photoUrls),
    updatedAt: now.toISOString(),
  };

  const next = [...existing, created];
  saveMockBranches(gymId, next);

  return {
    ok: true,
    branch: created,
    packageLimit: getPackageLimitForGym(gymId, next.length),
    source: 'mock',
  };
}

export async function updateManagerBranch(
  context: { gymId?: string; referenceDate?: Date },
  branchId: string,
  input: SaveBranchInput
): Promise<BranchMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerBranchesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockBranches(gymId, now);
  const current = existing.find((branch) => branch.id === branchId && branch.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Branch not found in your authorized gym scope.' };
  }

  const fieldErrors = validateBranchInput(input, existing, branchId);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const updated: ManagerBranchRecord = {
    ...current,
    name: input.name.trim(),
    description: input.description.trim() || null,
    address: input.address.trim(),
    locationLabel: input.locationLabel.trim(),
    phone: normalizePhone(input.phone),
    email: input.email.trim().toLowerCase() || null,
    status: input.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    openingHours: draftToOpeningHours(
      input.weeklyHours,
      input.timeZone || current.openingHours.timeZone
    ),
    facilities: sanitizeFacilities(input.facilities),
    photos: sanitizePhotos(input.photoUrls),
    updatedAt: now.toISOString(),
  };

  const next = existing.map((branch) => (branch.id === branchId ? updated : branch));
  saveMockBranches(gymId, next);

  return {
    ok: true,
    branch: updated,
    packageLimit: getPackageLimitForGym(gymId, next.length),
    source: 'mock',
  };
}

export async function setManagerBranchStatus(
  context: { gymId?: string; referenceDate?: Date },
  branchId: string,
  nextStatus: ManagerBranchStatus
): Promise<BranchMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerBranchesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockBranches(gymId, now);
  const current = existing.find((branch) => branch.id === branchId && branch.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Branch not found in your authorized gym scope.' };
  }

  const updated: ManagerBranchRecord = {
    ...current,
    status: nextStatus,
    updatedAt: now.toISOString(),
  };

  const next = existing.map((branch) => (branch.id === branchId ? updated : branch));
  saveMockBranches(gymId, next);

  return {
    ok: true,
    branch: updated,
    packageLimit: getPackageLimitForGym(gymId, next.length),
    source: 'mock',
  };
}

export async function saveBranchFacilities(
  context: { gymId?: string; referenceDate?: Date },
  branchId: string,
  facilities: SaveFacilityInput[]
): Promise<BranchMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerBranchesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockBranches(gymId, now);
  const current = existing.find((branch) => branch.id === branchId && branch.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Branch not found in your authorized gym scope.' };
  }

  if (facilities.some((item) => item.name.trim().length === 0)) {
    return { ok: false, message: 'Each facility must have a name.' };
  }

  const updated: ManagerBranchRecord = {
    ...current,
    facilities: sanitizeFacilities(facilities),
    updatedAt: now.toISOString(),
  };

  const next = existing.map((branch) => (branch.id === branchId ? updated : branch));
  saveMockBranches(gymId, next);

  return {
    ok: true,
    branch: updated,
    packageLimit: getPackageLimitForGym(gymId, next.length),
    source: 'mock',
  };
}

export async function saveBranchOpeningHours(
  context: { gymId?: string; referenceDate?: Date },
  branchId: string,
  openingHours: OpeningHours
): Promise<BranchMutationResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerBranchesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const existing = getOrSeedMockBranches(gymId, now);
  const current = existing.find((branch) => branch.id === branchId && branch.gymId === gymId);
  if (!current) {
    return { ok: false, message: 'Branch not found in your authorized gym scope.' };
  }

  const updated: ManagerBranchRecord = {
    ...current,
    openingHours,
    updatedAt: now.toISOString(),
  };

  const next = existing.map((branch) => (branch.id === branchId ? updated : branch));
  saveMockBranches(gymId, next);

  return {
    ok: true,
    branch: updated,
    packageLimit: getPackageLimitForGym(gymId, next.length),
    source: 'mock',
  };
}
