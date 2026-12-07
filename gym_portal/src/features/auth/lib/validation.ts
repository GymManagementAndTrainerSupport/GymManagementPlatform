import { EMAIL, normalizePhone, passwordOk } from '@/shared/utils/field-rules';

// Form checks before anything is sent. The backend checks again and has the final word.

/** Loose on purpose: anything a backend could accept as a phone number passes. */
const PHONE = /^\+?[0-9]{9,15}$/;

export type IdentifierKind = 'email' | 'phone';

export function identifierKind(value: string): IdentifierKind | null {
  const trimmed = value.trim();
  if (trimmed.includes('@')) return EMAIL.test(trimmed) && trimmed.length <= 254 ? 'email' : null;
  return PHONE.test(normalizePhone(trimmed)) ? 'phone' : null;
}

/** What is sent: a trimmed email, or the phone with spaces and dashes removed and +251 as 0. */
export function normalizeIdentifier(value: string): string {
  const trimmed = value.trim();
  return identifierKind(trimmed) === 'phone' ? normalizePhone(trimmed) : trimmed;
}

export type LoginErrors = Partial<
  Record<'identifier' | 'password', 'identifierRequired' | 'identifierFormat' | 'passwordRequired'>
>;

/** The password is never trimmed or changed: only its presence is checked. */
export function validateLogin(identifier: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  if (!identifier.trim()) errors.identifier = 'identifierRequired';
  else if (!identifierKind(identifier)) errors.identifier = 'identifierFormat';
  if (!password) errors.password = 'passwordRequired';
  return errors;
}

export type EmailError = 'emailRequired' | 'emailFormat';

export function validateEmail(email: string): EmailError | null {
  const trimmed = email.trim();
  if (!trimmed) return 'emailRequired';
  return EMAIL.test(trimmed) && trimmed.length <= 254 ? null : 'emailFormat';
}

export type NewPasswordErrors = Partial<
  Record<'password' | 'confirmPassword', 'passwordRule' | 'confirmMismatch'>
>;

/**
 * The platform's provisional password rule (8–128 characters, letters and digits), the same as
 * gym registration, until the backend publishes its own.
 */
export function validateNewPassword(password: string, confirm: string): NewPasswordErrors {
  const errors: NewPasswordErrors = {};
  if (!passwordOk(password)) errors.password = 'passwordRule';
  if (!confirm || confirm !== password) errors.confirmPassword = 'confirmMismatch';
  return errors;
}
