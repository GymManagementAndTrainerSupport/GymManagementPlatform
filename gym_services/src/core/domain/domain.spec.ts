import {
  AppError,
  Errors,
  Result,
  centsToEtbString,
  formatEtb,
  isPastDateInGymTimezone,
  parseEtbToCents,
  toGymDateString,
} from './index.js';

describe('Core Domain Primitives', () => {
  it('creates Result ok and err', () => {
    expect(Result.ok(42).ok).toBe(true);
    expect(Result.err(Errors.badRequest('bad')).ok).toBe(false);
  });

  it('creates standard AppError instances via Errors factory', () => {
    expect(Errors.badRequest('bad').status).toBe(400);
    expect(Errors.unauthorized().status).toBe(401);
    expect(Errors.forbidden().status).toBe(403);
    expect(Errors.notFound('Gym', '123').status).toBe(404);
    expect(Errors.conflict('dup').status).toBe(409);
    expect(Errors.unprocessable('invalid').status).toBe(422);
    expect(Errors.tooManyRequests().status).toBe(429);
    expect(Errors.internal().status).toBe(500);
  });

  it('formats ETB money consistently with 2 decimals', () => {
    expect(parseEtbToCents('1500.50')).toBe(150050);
    expect(centsToEtbString(150050)).toBe('1500.50');
    expect(formatEtb(99)).toBe('99.00');
    expect(() => parseEtbToCents(-5)).toThrow(AppError);
  });

  it('formats and compares dates in gym timezone', () => {
    const ref = new Date('2026-12-10T22:00:00.000Z');
    expect(toGymDateString(ref, 'Africa/Addis_Ababa')).toBe('2026-12-11');
    expect(
      isPastDateInGymTimezone(
        new Date('2026-12-10T10:00:00.000Z'),
        'Africa/Addis_Ababa',
        ref,
      ),
    ).toBe(true);
  });
});
