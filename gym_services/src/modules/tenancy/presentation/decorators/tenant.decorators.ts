import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { GymRole } from '../../domain/tenant-context.js';

export interface AuthenticatedUser {
  userId: string;
  gymId?: string;
  role?: GymRole;
  branchIds?: string[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    return request.user;
  },
);

export const ActiveGym = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    return request.user?.gymId;
  },
);
