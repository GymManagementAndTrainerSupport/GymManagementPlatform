import { ConfigService } from './config.service.js';

describe('ConfigService', () => {
  it('loads defaults when optional env vars are omitted', () => {
    const service = new ConfigService({ NODE_ENV: 'test' });
    expect(service.get('PORT')).toBe(3001);
    expect(service.get('REDIS_PORT')).toBe(6379);
    expect(service.isTest).toBe(true);
  });

  it('throws on invalid environment values', () => {
    expect(() => new ConfigService({ PORT: 'not-a-port' })).toThrow(
      /Invalid environment configuration/,
    );
  });
});
