export type GymRole =
  | 'ADMIN'
  | 'OWNER'
  | 'MANAGER'
  | 'RECEPTIONIST'
  | 'TRAINER'
  | 'MEMBER';

export interface TenantContextData {
  correlationId: string;
  userId?: string;
  gymId?: string;
  role?: GymRole;
  branchIds?: string[];
}

export interface AuthenticatedUser {
  userId: string;
  gymId?: string;
  role?: GymRole;
  branchIds?: string[];
}

export interface AccessTokenPayload {
  sub: string;
  gymId?: string;
  role?: GymRole;
  branchIds?: string[];
  type: 'access';
}
