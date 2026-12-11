import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Errors } from '@app/common';
import { AuthenticatedUser, TenancyService } from '@app/tenancy';
import { JwtTokenService } from '../../application/jwt.service.js';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorators.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtTokenService,
    private readonly tenancy: TenancyService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw Errors.unauthorized('Missing bearer token', 'MISSING_TOKEN');
    }

    const token = authHeader.slice(7).trim();
    const payload = await this.jwtService.verifyAccessToken(token);

    const user: AuthenticatedUser = {
      userId: payload.sub,
      gymId: payload.gymId,
      role: payload.role,
      branchIds: payload.branchIds,
    };

    request.user = user;
    this.tenancy.set({
      userId: user.userId,
      gymId: user.gymId,
      role: user.role,
      branchIds: user.branchIds,
    });

    return true;
  }
}
