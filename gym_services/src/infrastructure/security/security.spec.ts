import { ConfigService } from '../config/config.service.js';
import { JwtTokenService } from './jwt.service.js';
import { hashPassword, verifyPassword } from './password.js';

describe('Security Infrastructure', () => {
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
});
