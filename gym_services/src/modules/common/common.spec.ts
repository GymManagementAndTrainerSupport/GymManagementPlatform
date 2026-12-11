import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import {
  AppError,
  Errors,
  ProblemDetailsFilter,
  Result,
  centsToEtbString,
  formatEtb,
  isPastDateInGymTimezone,
  parseEtbToCents,
  toGymDateString,
} from './index.js';

describe('Common Primitives', () => {
  it('creates Result ok and err', () => {
    const ok = Result.ok(42);
    const err = Result.err(Errors.badRequest('bad'));
    expect(ok.ok).toBe(true);
    expect(err.ok).toBe(false);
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
    // 22:00 UTC is 01:00 next day in Africa/Addis_Ababa (UTC+3)
    expect(toGymDateString(ref, 'Africa/Addis_Ababa')).toBe('2026-12-11');
    expect(
      isPastDateInGymTimezone(
        new Date('2026-12-10T10:00:00.000Z'),
        'Africa/Addis_Ababa',
        ref,
      ),
    ).toBe(true);
  });

  it('formats exceptions as application/problem+json', () => {
    const filter = new ProblemDetailsFilter();
    const json = vi.fn();
    const type = vi.fn().mockReturnValue({ json });
    const status = vi.fn().mockReturnValue({ type });

    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({
          headers: { 'x-correlation-id': 'corr-1' },
          originalUrl: '/api/v1/test',
        }),
      }),
    } as unknown as ArgumentsHost;

    filter.catch(Errors.notFound('Member', 'ABE-1234', 'MEMBER_NOT_FOUND'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(type).toHaveBeenCalledWith('application/problem+json');
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 404,
        code: 'MEMBER_NOT_FOUND',
        detail: 'Member not found (ABE-1234)',
        instance: '/api/v1/test',
        correlationId: 'corr-1',
      }),
    );

    filter.catch(new BadRequestException(['field is required']), host);
    expect(status).toHaveBeenCalledWith(400);
  });
});
