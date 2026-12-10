import { AppError } from '@app/common';
import { TenancyService } from './tenancy.service.js';

describe('TenancyService', () => {
  it('isolates context across async runs and enforces required gymId', () => {
    const service = new TenancyService();

    expect(() => service.requireGymId()).toThrow(AppError);

    service.run({ correlationId: 'c1', gymId: 'gym-a', userId: 'u1' }, () => {
      expect(service.requireGymId()).toBe('gym-a');
      expect(service.requireUserId()).toBe('u1');
    });

    expect(service.getGymId()).toBeUndefined();
  });
});
