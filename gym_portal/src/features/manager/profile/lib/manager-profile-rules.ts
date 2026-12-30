import {
  SHARED_PROFILE_LIMITS,
  validateAvatarUrl,
  validateBasePersonalInfo,
  validatePasswordChangeInput,
} from '@/shared/utils/profile-rules';
import type {
  ManagerGender,
  ManagerPersonalInfoFieldErrors,
  ManagerPersonalInfoInput,
} from '../types/manager-profile.types';

export const MANAGER_PROFILE_LIMITS = {
  ...SHARED_PROFILE_LIMITS,
} as const;

export const MANAGER_GENDER_LABELS: Record<ManagerGender, string> = {
  FEMALE: 'Female',
  MALE: 'Male',
  NOT_SPECIFIED: 'Prefer not to say',
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export { validateAvatarUrl, validatePasswordChangeInput };

export function validateManagerPersonalInfo(
  input: ManagerPersonalInfoInput,
  referenceDate: Date = new Date()
): ManagerPersonalInfoFieldErrors {
  const errors: ManagerPersonalInfoFieldErrors = {
    ...validateBasePersonalInfo(input),
  };

  const dob = input.dateOfBirth.trim();
  if (dob) {
    if (!ISO_DATE.test(dob)) {
      errors.dateOfBirth = 'Use YYYY-MM-DD format.';
    } else {
      const parsed = new Date(`${dob}T12:00:00Z`);
      const todayIso = referenceDate.toISOString().slice(0, 10);
      if (Number.isNaN(parsed.getTime()) || dob > todayIso) {
        errors.dateOfBirth = 'Date of birth cannot be in the future.';
      }
    }
  }

  return errors;
}
