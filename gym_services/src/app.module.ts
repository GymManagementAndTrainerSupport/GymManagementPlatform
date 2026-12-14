import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import {
  AccountModule,
  GymModule,
  JwtAuthGuard,
  MembershipModule,
  ProblemDetailsFilter,
  RolesGuard,
  TenantContextMiddleware,
} from '@app/api';
import {
  ConfigModule,
  ConfigService,
  DatabaseModule,
  LoggingModule,
  MessagingModule,
  RedisModule,
  SecurityModule,
  TenancyModule,
} from '@app/infrastructure';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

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
    DatabaseModule,
    SecurityModule,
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
    consumer.apply(TenantContextMiddleware).forRoutes('{*path}');
  }
}
