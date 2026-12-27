import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { ProfileImageFieldErrors } from '@/shared/utils/profile-rules';
import {
  cleanTagList,
  validateAvatarUrl,
  validateMemberFitnessProfile,
  validateMemberPersonalInfo,
} from '../lib/member-profile-rules';
import { getOrSeedMockMemberProfile } from '../mocks/member-profile.mock';
import type {
  MemberFitnessProfileFieldErrors,
  MemberFitnessProfileInput,
  MemberPersonalInfoFieldErrors,
  MemberPersonalInfoInput,
  MemberProfileData,
  MemberProfileRecord,
  ProfileMemberContext,
} from '../types/member-profile.types';

// Member Profile data-access layer.
//
// TODO(api): gym_services has no live member identity or FR-PRG-08 fitness-profile
// endpoints wired yet. When backend endpoints ship, replace the mock calls below with
// apiClient calls without changing modal or section components:
//   GET   /member/profile          -> MemberProfileRecord
//   PATCH /member/profile/personal -> MemberPersonalInfoInput -> MemberProfileRecord (FR-ACC-07, FR-MEM-16)
//   PATCH /member/profile/fitness  -> MemberFitnessProfileInput -> MemberProfileRecord (FR-PRG-08)
//   PATCH /member/profile/photo    -> { avatarUrl: string | null } -> MemberProfileRecord
// Password change already routes through `changePassword` in src/features/auth/api/auth-api.ts.

export class MemberProfileUnavailableError extends Error {
  constructor(message = 'Member profile is not connected to a live backend API yet.') {
    super(message);
    this.name = 'MemberProfileUnavailableError';
  }
}

export type MemberPersonalSaveResult =
  | { ok: true; profile: MemberProfileRecord }
  | { ok: false; reason: 'invalid'; errors: MemberPersonalInfoFieldErrors; message: string };

export type MemberFitnessSaveResult =
  | { ok: true; profile: MemberProfileRecord }
  | { ok: false; reason: 'invalid'; errors: MemberFitnessProfileFieldErrors; message: string };

export type MemberImageSaveResult =
  | { ok: true; profile: MemberProfileRecord }
  | { ok: false; reason: 'invalid'; errors: ProfileImageFieldErrors; message: string };

function requireMocks() {
  if (!isMockDataEnabled()) {
    throw new MemberProfileUnavailableError();
  }
}

export async function getMemberProfileData(
  ctx: ProfileMemberContext,
  referenceDate: Date = new Date()
): Promise<MemberProfileData> {
  requireMocks();
  const profile = getOrSeedMockMemberProfile(ctx, referenceDate);
  return {
    profile: structuredClone(profile),
    source: 'mock',
  };
}

export async function updateMemberPersonalInfo(
  ctx: ProfileMemberContext,
  input: MemberPersonalInfoInput,
  referenceDate: Date = new Date()
): Promise<MemberPersonalSaveResult> {
  requireMocks();

  const errors = validateMemberPersonalInfo(input, referenceDate);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: 'Please fix the highlighted personal details.',
    };
  }

  const record = getOrSeedMockMemberProfile(ctx, referenceDate);
  record.personal = {
    fullName: input.fullName.trim(),
    email: input.email.trim() || null,
    phone: input.phone.trim(),
    dateOfBirth: input.dateOfBirth.trim() || null,
    gender: input.gender,
    address: input.address.trim() || null,
  };
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}

export async function updateMemberFitnessProfile(
  ctx: ProfileMemberContext,
  input: MemberFitnessProfileInput,
  referenceDate: Date = new Date()
): Promise<MemberFitnessSaveResult> {
  requireMocks();

  const errors = validateMemberFitnessProfile(input);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: 'Please check the highlighted fitness profile fields.',
    };
  }

  const record = getOrSeedMockMemberProfile(ctx, referenceDate);
  const rawDays = input.availableDaysPerWeek.trim();
  record.fitness = {
    ...record.fitness,
    fitnessGoal: input.fitnessGoal.trim(),
    experienceLevel: input.experienceLevel,
    availableDaysPerWeek: rawDays === '' ? null : Number(rawDays),
    foodPreferences: cleanTagList(input.foodPreferences),
    healthAndInjuryNotes: input.healthAndInjuryNotes.trim(),
  };
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}

export async function updateMemberProfileImage(
  ctx: ProfileMemberContext,
  avatarUrl: string,
  referenceDate: Date = new Date()
): Promise<MemberImageSaveResult> {
  requireMocks();

  const errors = validateAvatarUrl(avatarUrl);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: errors.avatarUrl ?? 'Invalid image URL.',
    };
  }

  const record = getOrSeedMockMemberProfile(ctx, referenceDate);
  record.avatarUrl = avatarUrl.trim() || null;
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}
