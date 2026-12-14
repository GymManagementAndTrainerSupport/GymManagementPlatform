import { Global, Module } from '@nestjs/common';
import { JwtTokenService } from './jwt.service.js';

@Global()
@Module({
  providers: [JwtTokenService],
  exports: [JwtTokenService],
})
export class SecurityModule {}
