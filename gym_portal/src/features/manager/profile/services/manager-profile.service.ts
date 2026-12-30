import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { ProfileImageFieldErrors } from '@/shared/utils/profile-rules';
import { validateAvatarUrl, validateManagerPersonalInfo } from '../lib/manager-profile-rules';
import { getOrSeedMockManagerProfile } from '../mocks/manager-profile.mock';
import type {
  ManagerPersonalInfoFieldErrors,
  ManagerPersonalInfoInput,
  ManagerProfileData,
  ManagerProfileRecord,
  ProfileManagerContext,
} from '../types/manager-profile.types';

// Manager Profile data-access layer.
// Replace the mock calls below with authenticated backend calls once live profile
// endpoints are implemented. Password change already routes through `changePassword`
// in src/features/auth/api/auth-api.ts.

export class ManagerProfileUnavailableError extends Error {
  constructor(message = 'Manager profile is not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerProfileUnavailableError';
  }
}

export type ManagerPersonalSaveResult =
  | { ok: true; profile: ManagerProfileRecord }
  | { ok: false; reason: 'invalid'; errors: ManagerPersonalInfoFieldErrors; message: string };

export type ManagerImageSaveResult =
  | { ok: true; profile: ManagerProfileRecord }
  | { ok: false; reason: 'invalid'; errors: ProfileImageFieldErrors; message: string };

function requireMocks() {
  if (!isMockDataEnabled()) {
    throw new ManagerProfileUnavailableError();
  }
}

export async function getManagerProfileData(
  ctx: ProfileManagerContext,
  referenceDate: Date = new Date()
): Promise<ManagerProfileData> {
  requireMocks();
  const profile = getOrSeedMockManagerProfile(ctx, referenceDate);
  return {
    profile: structuredClone(profile),
    source: 'mock',
  };
}

export async function updateManagerPersonalInfo(
  ctx: ProfileManagerContext,
  input: ManagerPersonalInfoInput,
  referenceDate: Date = new Date()
): Promise<ManagerPersonalSaveResult> {
  requireMocks();

  const errors = validateManagerPersonalInfo(input, referenceDate);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: 'Please fix the highlighted personal details.',
    };
  }

  const record = getOrSeedMockManagerProfile(ctx, referenceDate);
  record.personal = {
    fullName: input.fullName.trim(),
    email: input.email.trim() || null,
    phone: input.phone.trim(),
    gender: input.gender,
    dateOfBirth: input.dateOfBirth.trim() || null,
  };
  record.updatedAt = referenceDate.toISOString();

  return { ok: true, profile: structuredClone(record) };
}

export async function updateManagerProfileImage(
  ctx: ProfileManagerContext,
  avatarUrl: string,
  referenceDate: Date = new Date()
): Promise<ManagerImageSaveResult> {
  requireMocks();

  const errors = validateAvatarUrl(avatarUrl);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: errors.avatarUrl ?? 'Enter a valid profile photo.',
    };
  }

  const record = getOrSeedMockManagerProfile(ctx, referenceDate);
  record.avatarUrl = avatarUrl.trim() || null;
  record.updatedAt = referenceDate.toISOString();

  return { ok: true, profile: structuredClone(record) };
}
