import type { GymRole } from '@app/tenancy';

export interface AccessTokenPayload {
  sub: string;
  gymId?: string;
  role?: GymRole;
  branchIds?: string[];
  type: 'access';
}
