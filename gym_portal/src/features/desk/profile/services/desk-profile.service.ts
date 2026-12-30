import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { ProfileImageFieldErrors } from '@/shared/utils/profile-rules';
import { validateAvatarUrl, validateDeskPersonalInfo } from '../lib/desk-profile-rules';
import { getOrSeedMockDeskProfile } from '../mocks/desk-profile.mock';
import type {
  DeskPersonalInfoFieldErrors,
  DeskPersonalInfoInput,
  DeskProfileData,
  DeskProfileRecord,
  ProfileDeskContext,
} from '../types/desk-profile.types';

// Receptionist Profile data-access layer.
//
// TODO(api): gym_services does not yet expose receptionist profile update endpoints.
// When backend identity/staff profile endpoints ship, replace the mock calls below with
// authenticated `apiClient` calls without altering UI components:
//   GET   /desk/profile
//   PATCH /desk/profile/personal  -> DeskPersonalInfoInput -> DeskProfileRecord (FR-ACC-07)
//   PATCH /desk/profile/photo     -> { avatarUrl: string | null } -> DeskProfileRecord
// Password change already routes through `changePassword` in src/features/auth/api/auth-api.ts.

export class DeskProfileUnavailableError extends Error {
  constructor(message = 'Receptionist profile is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskProfileUnavailableError';
  }
}

export type DeskPersonalSaveResult =
  | { ok: true; profile: DeskProfileRecord }
  | { ok: false; reason: 'invalid'; errors: DeskPersonalInfoFieldErrors; message: string };

export type DeskImageSaveResult =
  | { ok: true; profile: DeskProfileRecord }
  | { ok: false; reason: 'invalid'; errors: ProfileImageFieldErrors; message: string };

function requireMocks() {
  if (!isMockDataEnabled()) {
    throw new DeskProfileUnavailableError();
  }
}

export async function getDeskProfileData(
  ctx: ProfileDeskContext,
  referenceDate: Date = new Date()
): Promise<DeskProfileData> {
  requireMocks();
  const profile = getOrSeedMockDeskProfile(ctx, referenceDate);
  return {
    profile: structuredClone(profile),
    source: 'mock',
  };
}

export async function updateDeskPersonalInfo(
  ctx: ProfileDeskContext,
  input: DeskPersonalInfoInput,
  referenceDate: Date = new Date()
): Promise<DeskPersonalSaveResult> {
  requireMocks();

  const errors = validateDeskPersonalInfo(input);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: 'Please fix the highlighted personal details.',
    };
  }

  const record = getOrSeedMockDeskProfile(ctx, referenceDate);
  record.personal = {
    fullName: input.fullName.trim(),
    email: input.email.trim() || null,
    phone: input.phone.trim(),
  };
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}

export async function updateDeskProfileImage(
  ctx: ProfileDeskContext,
  avatarUrl: string,
  referenceDate: Date = new Date()
): Promise<DeskImageSaveResult> {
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

  const record = getOrSeedMockDeskProfile(ctx, referenceDate);
  record.avatarUrl = avatarUrl.trim() || null;
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}
