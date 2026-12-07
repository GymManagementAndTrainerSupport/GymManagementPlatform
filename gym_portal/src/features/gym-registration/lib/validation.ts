import type { BranchDraft, RegistrationForm } from '../types';

// Field rules. The backend has no published DTO or auth rules yet, so these are provisional and
// must be aligned with the backend contract when it exists; the backend stays authoritative.

/** Three uppercase Latin letters (FR-GYM-02: a unique three-letter gym code). */
export const GYM_CODE = /^[A-Z]{3}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/**
 * The form a phone number is checked and sent in: spaces and dashes removed, and the Ethiopian
 * country code written as the local 0 ("+251 996 291 651" → "0996291651").
 */
export const normalizePhone = (value: string) =>
  value
    .trim()
    .replace(/[\s-]/g, '')
    .replace(/^\+251/, '0');

/** Phone: 10 to 12 digits after normalizing, optionally with a leading "+" (other countries). */
export const phoneOk = (value: string) => /^\+?[0-9]{10,12}$/.test(normalizePhone(value));
/** Provisional password rule: 8–128 characters with at least one letter and one digit. */
export const passwordOk = (value: string) =>
  value.length >= 8 && value.length <= 128 && /[A-Za-z]/.test(value) && /\d/.test(value);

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
