import { EMAIL, normalizePhone, passwordOk, phoneOk } from '@/shared/utils/field-rules';
import type { BranchDraft, RegistrationForm } from '../types';

// Field rules. Email, phone and password rules are shared with the other public forms
// (shared/utils/field-rules.ts); the backend stays authoritative.

export { EMAIL, normalizePhone, passwordOk, phoneOk };

/** Three uppercase Latin letters (FR-GYM-02: a unique three-letter gym code). */
export const GYM_CODE = /^[A-Z]{3}$/;

/** Error keys match the dictionary's `errors` entries. */
export type FieldErrors = Record<string, string>;

const text = (value: string, min: number, max: number) => {
  const length = value.trim().length;
  return length >= min && length <= max;
};

/**
 * Suggests a three-letter code from the gym name: the initials of its words, topped up with the
 * next letters in order ("Power Zone Gym" → PZG, "Alpha Fitness" → AFL, "Elite" → ELI). Only Latin
 * letters count; returns '' when there are too few. A suggestion is never a guarantee of
 * uniqueness: availability is checked with the backend.
 */
export function suggestGymCode(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);
  if (words.length === 0) return '';
  const letters = words.slice(0, 3).map((word) => word[0]);
  const rest = words.flatMap((word) => word.slice(1).split(''));
  while (letters.length < 3 && rest.length > 0) letters.push(rest.shift()!);
  return letters.length === 3 ? letters.join('') : '';
}

export function validateGym(gym: RegistrationForm['gym']): FieldErrors {
  const errors: FieldErrors = {};
  if (!text(gym.name, 2, 100)) errors['gym.name'] = 'gymName';
  if (!GYM_CODE.test(gym.code)) errors['gym.code'] = 'gymCode';
  if (gym.contactEmail && !EMAIL.test(gym.contactEmail.trim()))
    errors['gym.contactEmail'] = 'email';
  if (gym.contactPhone && !phoneOk(gym.contactPhone)) errors['gym.contactPhone'] = 'phone';
  return errors;
}

export function validateOwner(owner: RegistrationForm['owner']): FieldErrors {
  const errors: FieldErrors = {};
  if (!text(owner.fullName, 2, 100)) errors['owner.fullName'] = 'fullName';
  if (!EMAIL.test(owner.email.trim())) errors['owner.email'] = 'email';
  if (!phoneOk(owner.phone)) errors['owner.phone'] = 'phone';
  if (!passwordOk(owner.password)) errors['owner.password'] = 'password';
  if (owner.confirmPassword !== owner.password || !owner.confirmPassword)
    errors['owner.confirmPassword'] = 'confirmPassword';
  return errors;
}

export function validateBranch(branch: BranchDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!text(branch.name, 2, 80)) errors.name = 'branchName';
  if (!text(branch.city, 2, 80)) errors.city = 'city';
  if (branch.phone && !phoneOk(branch.phone)) errors.phone = 'phone';
  return errors;
}

/** Branch limit of the chosen package: null means unlimited; undefined when no package is chosen. */
export function branchLimitError(
  branchCount: number,
  maxBranches: number | null | undefined
): boolean {
  return maxBranches !== undefined && maxBranches !== null && branchCount > maxBranches;
}
