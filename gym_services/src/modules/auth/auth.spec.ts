import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@app/config';
import { TenancyService } from '@app/tenancy';
import {
  hashPassword,
  verifyPassword,
  JwtTokenService,
  JwtAuthGuard,
  RolesGuard,
} from './index.js';

describe('AuthModule', () => {
  it('hashes and verifies passwords with argon2id', async () => {
    const hash = await hashPassword('Secret123!');
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, 'Secret123!')).toBe(true);
    expect(await verifyPassword(hash, 'Wrong123!')).toBe(false);
  });

  it('signs and verifies RS256 access tokens', async () => {
    const config = new ConfigService({ NODE_ENV: 'test' });
    const jwt = new JwtTokenService(config);
    await jwt.onModuleInit();

    const token = await jwt.signAccessToken({
      sub: 'user-1',
      gymId: 'gym-1',
      role: 'MANAGER',
      branchIds: ['branch-1'],
    });

    const payload = await jwt.verifyAccessToken(token);
    expect(payload.sub).toBe('user-1');
    expect(payload.gymId).toBe('gym-1');
    expect(payload.role).toBe('MANAGER');

    await expect(jwt.verifyAccessToken(`${token}tamper`)).rejects.toThrow();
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
});
