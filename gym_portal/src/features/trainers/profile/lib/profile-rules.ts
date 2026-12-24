import { EMAIL, normalizePhone, passwordOk, phoneOk } from '@/shared/utils/field-rules';
import type {
  PasswordChangeFieldErrors,
  PersonalInfoFieldErrors,
  PersonalInfoInput,
  ProfessionalInfoFieldErrors,
  ProfessionalInfoInput,
  ProfileImageFieldErrors,
  TrainerProfileSection,
} from '../types/trainer-profile.types';

export const PROFILE_LIMITS = {
  fullNameMax: 80,
  titleMax: 80,
  bioMax: 600,
  tagMax: 50,
  maxItemsPerList: 12,
  maxYearsExperience: 60,
  avatarUrlMax: 500,
  avatarDataUrlMax: 450_000,
} as const;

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
  const errors: PersonalInfoFieldErrors = {};
  const name = input.fullName.trim();
  const email = input.email.trim();
  const phone = normalizePhone(input.phone);

  if (name.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (name.length > PROFILE_LIMITS.fullNameMax) {
    errors.fullName = `Full name must be ${PROFILE_LIMITS.fullNameMax} characters or fewer.`;
  }

  if (email.length > 0 && !EMAIL.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!phone || !phoneOk(phone)) {
    errors.phone = 'Enter a valid 10–12 digit phone number.';
  }

  return errors;
}

export function cleanTagList(values: string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim().slice(0, PROFILE_LIMITS.tagMax);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= PROFILE_LIMITS.maxItemsPerList) break;
  }
  return cleaned;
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

const SAFE_IMAGE_DATA_URI = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function validateAvatarUrl(raw: string): ProfileImageFieldErrors {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('data:')) {
    if (!SAFE_IMAGE_DATA_URI.test(trimmed)) {
      return { avatarUrl: 'Choose a valid PNG, JPG, WebP, or GIF image.' };
    }
    if (trimmed.length > PROFILE_LIMITS.avatarDataUrlMax) {
      return { avatarUrl: 'Selected image is too large. Please choose a smaller image.' };
    }
    return {};
  }
  if (trimmed.length > PROFILE_LIMITS.avatarUrlMax) {
    return { avatarUrl: `Image URL must be ${PROFILE_LIMITS.avatarUrlMax} characters or fewer.` };
  }
  if (trimmed.startsWith('/')) return {};
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { avatarUrl: 'Enter an http://, https://, or relative /images/... URL.' };
    }
    return {};
  } catch {
    return { avatarUrl: 'Enter a valid image URL.' };
  }
}

export function validatePasswordChangeInput(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): PasswordChangeFieldErrors {
  const errors: PasswordChangeFieldErrors = {};
  if (!input.currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }
  if (!passwordOk(input.newPassword)) {
    errors.newPassword =
      'New password must be 8–128 characters with at least one letter and one digit.';
  } else if (input.newPassword === input.currentPassword) {
    errors.newPassword = 'Choose a new password different from your current password.';
  }
  if (input.confirmPassword !== input.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}
