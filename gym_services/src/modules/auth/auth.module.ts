import { Global, Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { JwtTokenService } from './application/jwt.service.js';
import { JwtAuthGuard } from './presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from './presentation/guards/roles.guard.js';

@Global()
@Module({
  providers: [AuthService, JwtTokenService, JwtAuthGuard, RolesGuard],
  exports: [AuthService, JwtTokenService, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
