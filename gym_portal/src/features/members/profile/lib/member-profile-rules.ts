import {
  cleanTagList,
  SHARED_PROFILE_LIMITS,
  validateAvatarUrl,
  validateBasePersonalInfo,
  validatePasswordChangeInput,
} from '@/shared/utils/profile-rules';
import type {
  FitnessExperienceLevel,
  MemberFitnessProfileFieldErrors,
  MemberFitnessProfileInput,
  MemberGender,
  MemberPersonalInfoFieldErrors,
  MemberPersonalInfoInput,
} from '../types/member-profile.types';

export const MEMBER_PROFILE_LIMITS = {
  ...SHARED_PROFILE_LIMITS,
  addressMax: 160,
  goalMax: 160,
  healthNotesMax: 400,
} as const;

export const MEMBER_GENDER_LABELS: Record<MemberGender, string> = {
  FEMALE: 'Female',
  MALE: 'Male',
  NOT_SPECIFIED: 'Not specified',
};

export const EXPERIENCE_LEVEL_LABELS: Record<FitnessExperienceLevel, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
};

export const SUGGESTED_FITNESS_GOALS = [
  'Strength & conditioning',
  'Weight loss',
  'Muscle gain',
  'General fitness',
  'Mobility & recovery',
] as const;

export const SUGGESTED_FOOD_PREFERENCES = [
  'High protein',
  'Fasting-friendly',
  'No pork',
  'Vegetarian',
  'Dairy-free',
  'Low sugar',
] as const;

export { cleanTagList, validateAvatarUrl, validatePasswordChangeInput };

export function validateMemberPersonalInfo(
  input: MemberPersonalInfoInput,
  referenceDate: Date = new Date()
): MemberPersonalInfoFieldErrors {
  const errors: MemberPersonalInfoFieldErrors = validateBasePersonalInfo({
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
  });

  const dob = input.dateOfBirth.trim();
  if (dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      errors.dateOfBirth = 'Enter a valid date of birth (YYYY-MM-DD).';
    } else {
      const parsed = new Date(`${dob}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dob) {
        errors.dateOfBirth = 'Enter a valid calendar date.';
      } else {
        const ageYears =
          (referenceDate.getTime() - parsed.getTime()) / (365.2425 * 86_400_000);
        if (ageYears < 12) {
          errors.dateOfBirth = 'Member age must be at least 12 years.';
        } else if (ageYears > 110) {
          errors.dateOfBirth = 'Enter a valid date of birth.';
        }
      }
    }
  }

  if (input.address.trim().length > MEMBER_PROFILE_LIMITS.addressMax) {
    errors.address = `Address must be ${MEMBER_PROFILE_LIMITS.addressMax} characters or fewer.`;
  }

  return errors;
}

export function validateMemberFitnessProfile(
  input: MemberFitnessProfileInput
): MemberFitnessProfileFieldErrors {
  const errors: MemberFitnessProfileFieldErrors = {};
  const goal = input.fitnessGoal.trim();

  if (goal.length > MEMBER_PROFILE_LIMITS.goalMax) {
    errors.fitnessGoal = `Fitness goal must be ${MEMBER_PROFILE_LIMITS.goalMax} characters or fewer.`;
  }

  const daysRaw = input.availableDaysPerWeek.trim();
  if (daysRaw !== '') {
    const num = Number(daysRaw);
    if (!Number.isInteger(num) || num < 1 || num > 7) {
      errors.availableDaysPerWeek = 'Training days per week must be a whole number from 1 to 7.';
    }
  }

  if (input.healthAndInjuryNotes.trim().length > MEMBER_PROFILE_LIMITS.healthNotesMax) {
    errors.healthAndInjuryNotes = `Health & injury notes must be ${MEMBER_PROFILE_LIMITS.healthNotesMax} characters or fewer.`;
  }

  return errors;
}

export function formatMemberBirthDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
