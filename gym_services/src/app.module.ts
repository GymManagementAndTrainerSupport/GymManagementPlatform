import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@app/config';
import { CommonModule, ProblemDetailsFilter } from '@app/common';
import { LoggingModule } from '@app/logging';
import { ValidationModule } from '@app/validation';
import { DatabaseModule } from '@app/database';
import { TenancyModule, TenantContextMiddleware } from '@app/tenancy';
import { AuthModule, JwtAuthGuard, RolesGuard } from '@app/auth';
import { RedisModule } from '@app/redis';
import { ContractsModule } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { AccountModule } from './modules/account/index.js';
import { GymModule } from './modules/gym/index.js';
import { MembershipModule } from './modules/membership/index.js';

@Module({
  imports: [
    ConfigModule,
    TenancyModule,
    LoggingModule,
    RedisModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST'),
          port: config.get('REDIS_PORT'),
          password: config.get('REDIS_PASSWORD'),
          lazyConnect: true,
        },
      }),
    }),
    ValidationModule,
    DatabaseModule,
    CommonModule,
    AuthModule,
    ContractsModule,
    MessagingModule,
    AccountModule,
    GymModule,
    MembershipModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: ProblemDetailsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantContextMiddleware).forRoutes('*');
  }
}
