import {
  cleanTagList,
  SHARED_PROFILE_LIMITS,
  validateAvatarUrl,
  validateBasePersonalInfo,
  validatePasswordChangeInput,
} from '@/shared/utils/profile-rules';
import type {
  PersonalInfoFieldErrors,
  PersonalInfoInput,
  ProfessionalInfoFieldErrors,
  ProfessionalInfoInput,
  TrainerProfileSection,
} from '../types/trainer-profile.types';

export const PROFILE_LIMITS = {
  ...SHARED_PROFILE_LIMITS,
  titleMax: 80,
  bioMax: 600,
  maxYearsExperience: 60,
} as const;

export { cleanTagList, validateAvatarUrl, validatePasswordChangeInput };

export const SUGGESTED_SPECIALTIES = [
  'Strength training',
  'Powerlifting',
  'Conditioning',
  'Mobility',
  'Weight loss',
  'Muscle hypertrophy',
  'Nutrition coaching',
  'Injury recovery',
] as const;

export function resolveProfileSection(raw: string | null | undefined): TrainerProfileSection {
  if (raw === 'personal' || raw === 'info') return 'personal';
  if (raw === 'professional' || raw === 'public-profile') return 'professional';
  if (raw === 'image' || raw === 'photo') return 'image';
  if (raw === 'availability') return 'availability';
  if (raw === 'security' || raw === 'settings') return 'security';
  return 'overview';
}

export function validatePersonalInfo(input: PersonalInfoInput): PersonalInfoFieldErrors {
  return validateBasePersonalInfo(input);
}

export function validateProfessionalInfo(
  input: ProfessionalInfoInput
): ProfessionalInfoFieldErrors {
  const errors: ProfessionalInfoFieldErrors = {};
  const title = input.professionalTitle.trim();
  const bio = input.bio.trim();

  if (title.length > PROFILE_LIMITS.titleMax) {
    errors.professionalTitle = `Title must be ${PROFILE_LIMITS.titleMax} characters or fewer.`;
  }
  if (bio.length > PROFILE_LIMITS.bioMax) {
    errors.bio = `Biography must be ${PROFILE_LIMITS.bioMax} characters or fewer.`;
  }

  const rawYears = input.yearsOfExperience.trim();
  if (rawYears !== '') {
    const num = Number(rawYears);
    if (!Number.isInteger(num) || num < 0 || num > PROFILE_LIMITS.maxYearsExperience) {
      errors.yearsOfExperience = `Years of experience must be a whole number between 0 and ${PROFILE_LIMITS.maxYearsExperience}.`;
    }
  }

  return errors;
}
