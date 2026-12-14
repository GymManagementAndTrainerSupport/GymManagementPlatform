import { ArgumentsHost, BadRequestException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccountService, GymService, MembershipService } from '@app/application';
import { Errors } from '@app/domain';
import { ConfigService, JwtTokenService, TenancyService } from '@app/infrastructure';
import { JwtAuthGuard, ProblemDetailsFilter, RolesGuard } from './index.js';
import { AccountController } from './controllers/account.controller.js';
import { GymController } from './controllers/gym.controller.js';
import { MembershipController } from './controllers/membership.controller.js';

describe('API Layer', () => {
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

  it('enforces JwtAuthGuard and RolesGuard', async () => {
    const config = new ConfigService({ NODE_ENV: 'test' });
    const jwt = new JwtTokenService(config);
    await jwt.onModuleInit();
    const tenancy = new TenancyService();

    const token = await jwt.signAccessToken({
      sub: 'user-2',
      gymId: 'gym-2',
      role: 'OWNER',
    });

    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;

    const guard = new JwtAuthGuard(reflector, jwt, tenancy);
    const req: { headers: Record<string, string>; user?: unknown } = {
      headers: { authorization: `Bearer ${token}` },
    };
    const ctx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;

    await tenancy.run({ correlationId: 'c1' }, async () => {
      const ok = await guard.canActivate(ctx);
      expect(ok).toBe(true);
      expect(tenancy.getUserId()).toBe('user-2');
      expect(tenancy.getGymId()).toBe('gym-2');
    });

    const rolesReflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['ADMIN']),
    } as unknown as Reflector;
    const rolesGuard = new RolesGuard(rolesReflector);
    expect(() => rolesGuard.canActivate(ctx)).toThrow(/permission/);
  });

  it('returns status from Account, Gym, and Membership controllers', () => {
    expect(new AccountController(new AccountService()).getStatus()).toEqual({
      module: 'account',
      status: 'ready',
    });
    expect(new GymController(new GymService()).getStatus()).toEqual({
      module: 'gym',
      status: 'ready',
    });
    expect(new MembershipController(new MembershipService()).getHello()).toBe(
      'Hello World!',
    );
  });
});
