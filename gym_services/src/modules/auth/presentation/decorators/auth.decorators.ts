import { SetMetadata } from '@nestjs/common';
import type { GymRole } from '@app/tenancy';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const Roles = (...roles: GymRole[]) => SetMetadata(ROLES_KEY, roles);
