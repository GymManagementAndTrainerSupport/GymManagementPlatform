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
