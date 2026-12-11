import { EMAIL, normalizePhone, passwordOk, phoneOk } from '@/shared/utils/field-rules';
import type { JoinFieldErrors, JoinPlan, MemberDetails } from '../types';

// Member details rules. Provisional until the backend publishes its member registration DTO; the
// backend checks everything again and stays authoritative.

export type DetailsDraft = Omit<MemberDetails, 'gender'> & {
  gender: MemberDetails['gender'] | '';
  confirmPassword: string;
};

export const emptyDetails: DetailsDraft = {
  fullName: '',
  email: '',
  phone: '',
  gender: '',
  dateOfBirth: '',
  password: '',
  confirmPassword: '',
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar date in the past, at most 120 years ago. */
export function dateOfBirthOk(value: string, today = new Date()): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const oldest = Date.UTC(today.getFullYear() - 120, today.getMonth(), today.getDate());
  return date.getTime() < now && date.getTime() >= oldest;
}

/** Error keys match the dictionary's `join.errors` entries. */
export function validateDetails(draft: DetailsDraft): JoinFieldErrors {
  const errors: JoinFieldErrors = {};
  const name = draft.fullName.trim();
  if (name.length < 2 || name.length > 100) errors.fullName = 'fullName';
  const email = draft.email.trim();
  if (!EMAIL.test(email) || email.length > 254) errors.email = 'email';
  if (!phoneOk(draft.phone)) errors.phone = 'phone';
  if (draft.gender !== 'female' && draft.gender !== 'male') errors.gender = 'gender';
  if (!dateOfBirthOk(draft.dateOfBirth)) errors.dateOfBirth = 'dateOfBirth';
  if (!passwordOk(draft.password)) errors.password = 'password';
  if (!draft.confirmPassword || draft.confirmPassword !== draft.password)
    errors.confirmPassword = 'confirmPassword';
  return errors;
}

/** What is sent: trimmed, phone normalized, no confirmation field. */
export function toMemberDetails(draft: DetailsDraft): MemberDetails {
  return {
    fullName: draft.fullName.trim(),
    email: draft.email.trim(),
    phone: normalizePhone(draft.phone),
    gender: draft.gender as MemberDetails['gender'],
    dateOfBirth: draft.dateOfBirth,
    password: draft.password,
  };
}

/** Price of a plan at a branch; null when the plan can't be bought there. */
export function priceAt(plan: JoinPlan, branchId: string | null): number | null {
  if (plan.pricing.kind === 'single') {
    return !plan.requiresBranch || (branchId && plan.branchIds.includes(branchId))
      ? plan.pricing.price
      : null;
  }
  return plan.pricing.prices.find((p) => p.branchId === branchId)?.price ?? null;
}

/** Lowest and highest price of a plan across the branches where it is sold. */
export function priceRange(plan: JoinPlan): { min: number; max: number } {
  if (plan.pricing.kind === 'single') return { min: plan.pricing.price, max: plan.pricing.price };
  const prices = plan.pricing.prices.map((p) => p.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}
