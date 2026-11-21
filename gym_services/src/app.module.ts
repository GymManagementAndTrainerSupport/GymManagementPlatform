import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { TenantModule } from './modules/tenant/tenant.module.js';
import { MembershipModule } from './modules/membership/membership.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CommonModule } from './modules/common/common.module.js';
import { ConfigModule } from './modules/config/config.module.js';
import { ContractsModule } from './modules/contracts/contracts.module.js';
import { DatabaseModule } from './modules/database/database.module.js';
import { LoggingModule } from './modules/logging/logging.module.js';
import { MessagingModule } from './modules/messaging/messaging.module.js';
import { TenancyModule } from './modules/tenancy/tenancy.module.js';
import { ValidationModule } from './modules/validation/validation.module.js';

@Module({
  imports: [
    CommonModule,
    ConfigModule,
    LoggingModule,
    ValidationModule,
    DatabaseModule,
    TenancyModule,
    AuthModule,
    ContractsModule,
    MessagingModule,
    IdentityModule,
    TenantModule,
    MembershipModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

