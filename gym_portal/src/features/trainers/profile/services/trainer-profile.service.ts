import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerScheduleData } from '../../schedule/services/trainer-schedule.service';
import {
  cleanTagList,
  validateAvatarUrl,
  validatePersonalInfo,
  validateProfessionalInfo,
} from '../lib/profile-rules';
import { getOrSeedMockProfile } from '../mocks/trainer-profile.mock';
import type {
  PersonalInfoFieldErrors,
  PersonalInfoInput,
  ProfessionalInfoFieldErrors,
  ProfessionalInfoInput,
  ProfileImageFieldErrors,
  ProfileTrainerContext,
  TrainerProfileData,
  TrainerProfileRecord,
} from '../types/trainer-profile.types';

// Trainer My Profile data-access layer.
//
// TODO(api): gym_services (src/modules/identity/identity.controller.ts is a scaffold stub) and
// src/shared/lib/api-client.ts have no user profile, trainer public-profile, or image upload
// endpoints yet (no OpenAPI contract). Expected contracts per SRS FR-ACC-07 & FR-TRN-13:
//   GET   /trainer/profile            -> TrainerProfileRecord (personal + FR-TRN-13 public fields)
//   PATCH /trainer/profile/personal   -> PersonalInfoInput -> TrainerProfileRecord (FR-ACC-07)
//   PATCH /trainer/profile/public     -> ProfessionalInfoInput -> TrainerProfileRecord (FR-TRN-13)
//   PATCH /trainer/profile/photo      -> { avatarUrl: string | null } -> TrainerProfileRecord
//   POST  /trainer/profile/photo/upload (optional multipart storage when backend adds file uploads)
// Password change already uses `changePassword` in src/features/auth/api/auth-api.ts
// (`POST /auth/password/change` when live, `mockChangePassword` when mock data is enabled).
// Availability reuses `trainer-schedule.service.ts` (`FR-APT-01`).

export class TrainerProfileUnavailableError extends Error {
  constructor(message = 'Trainer profile is not connected to a live backend API yet.') {
    super(message);
    this.name = 'TrainerProfileUnavailableError';
  }
}

export type PersonalSaveResult =
  | { ok: true; profile: TrainerProfileRecord }
  | { ok: false; reason: 'invalid'; errors: PersonalInfoFieldErrors; message: string };

export type ProfessionalSaveResult =
  | { ok: true; profile: TrainerProfileRecord }
  | { ok: false; reason: 'invalid'; errors: ProfessionalInfoFieldErrors; message: string };

export type ProfileImageSaveResult =
  | { ok: true; profile: TrainerProfileRecord }
  | { ok: false; reason: 'invalid'; errors: ProfileImageFieldErrors; message: string };

function requireMocks() {
  if (!isMockDataEnabled()) {
    throw new TrainerProfileUnavailableError();
  }
}

export async function getTrainerProfileData(
  ctx: ProfileTrainerContext,
  referenceDate: Date = new Date()
): Promise<TrainerProfileData> {
  requireMocks();

  const [profile, scheduleData] = await Promise.all([
    Promise.resolve(getOrSeedMockProfile(ctx, referenceDate)),
    getTrainerScheduleData({ trainerId: ctx.trainerId, gymId: ctx.gymId }, referenceDate),
  ]);

  return {
    profile: structuredClone(profile),
    availability: structuredClone(scheduleData.availability),
    branches: scheduleData.branches,
    source: 'mock',
  };
}

export async function updateTrainerPersonalInfo(
  ctx: ProfileTrainerContext,
  input: PersonalInfoInput,
  referenceDate: Date = new Date()
): Promise<PersonalSaveResult> {
  requireMocks();

  const errors = validatePersonalInfo(input);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: 'Please fix the highlighted personal details.',
    };
  }

  const record = getOrSeedMockProfile(ctx, referenceDate);
  record.personal = {
    fullName: input.fullName.trim(),
    email: input.email.trim() || null,
    phone: input.phone.trim(),
  };
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}

export async function updateTrainerProfessionalInfo(
  ctx: ProfileTrainerContext,
  input: ProfessionalInfoInput,
  referenceDate: Date = new Date()
): Promise<ProfessionalSaveResult> {
  requireMocks();

  const errors = validateProfessionalInfo(input);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: 'Please check the highlighted professional details.',
    };
  }

  const record = getOrSeedMockProfile(ctx, referenceDate);
  const rawYears = input.yearsOfExperience.trim();
  record.professional = {
    ...record.professional,
    professionalTitle: input.professionalTitle.trim(),
    bio: input.bio.trim() || null,
    specialties: cleanTagList(input.specialties),
    certifications: cleanTagList(input.certifications),
    yearsOfExperience: rawYears === '' ? null : Number(rawYears),
    languages: cleanTagList(input.languages),
  };
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}

export async function updateTrainerProfileImage(
  ctx: ProfileTrainerContext,
  rawAvatarUrl: string,
  referenceDate: Date = new Date()
): Promise<ProfileImageSaveResult> {
  requireMocks();

  const errors = validateAvatarUrl(rawAvatarUrl);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      reason: 'invalid',
      errors,
      message: errors.avatarUrl ?? 'Enter a valid profile image URL.',
    };
  }

  const record = getOrSeedMockProfile(ctx, referenceDate);
  record.avatarUrl = rawAvatarUrl.trim() || null;
  record.updatedAt = new Date().toISOString();

  return { ok: true, profile: structuredClone(record) };
}
