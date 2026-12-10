import { Errors } from '../errors.js';

/** NFR-05: Money is stored with 2 decimals in ETB and serialized as a string. */
export function parseEtbToCents(amount: string | number): number {
  const num = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(num) || num < 0) {
    throw Errors.badRequest('Invalid ETB amount', 'INVALID_MONEY_AMOUNT');
  }
  return Math.round(num * 100);
}

export function centsToEtbString(cents: number): string {
  if (!Number.isFinite(cents) || cents < 0) {
    throw Errors.badRequest('Invalid cents amount', 'INVALID_MONEY_AMOUNT');
  }
  return (Math.round(cents) / 100).toFixed(2);
}

export function formatEtb(amount: string | number): string {
  return centsToEtbString(parseEtbToCents(amount));
}
