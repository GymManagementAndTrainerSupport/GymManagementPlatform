// Field rules shared by the public forms (gym registration, joining a gym). The backend has no
// published DTO or auth rules yet, so these are provisional and must be aligned with the backend
// contract when it exists; the backend stays authoritative.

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
