import { normalizePhone } from './field-rules';

/** Letters and digits only, lower case: member codes match in any case and without hyphens (FR-MEM-05). */
export function compactMemberCode(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Matches a member code against a user search term ignoring case and hyphens (FR-MEM-05). */
export function matchesMemberCode(memberCode: string, searchTerm: string): boolean {
  const compactQuery = compactMemberCode(searchTerm);
  if (!compactQuery) return false;
  return compactMemberCode(memberCode).includes(compactQuery);
}

/** Matches phone numbers across spaces, dashes, or +251 / 0 prefixes. */
export function matchesMemberPhone(phone: string, searchTerm: string): boolean {
  const normalizedTerm = normalizePhone(searchTerm).replace(/^\+/, '');
  if (!normalizedTerm || !/^\d+$/.test(normalizedTerm)) return false;
  const normalizedPhone = normalizePhone(phone).replace(/^\+/, '');
  return normalizedPhone.includes(normalizedTerm);
}
