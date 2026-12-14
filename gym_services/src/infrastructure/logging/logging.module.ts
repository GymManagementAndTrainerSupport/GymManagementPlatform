import { Global, Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ConfigService } from '../config/config.service.js';
import { TenancyService } from '../tenancy/tenancy.service.js';

@Global()
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService, TenancyService],
      useFactory: (config: ConfigService, tenancy: TenancyService) => ({
        pinoHttp: {
          level: config.isTest ? 'silent' : config.get('LOG_LEVEL'),
          genReqId: (req: IncomingMessage, res: ServerResponse) => {
            const existing = req.headers['x-correlation-id'];
            const id =
              typeof existing === 'string' && existing.length > 0
                ? existing
                : randomUUID();
            res.setHeader('x-correlation-id', id);
            return id;
          },
          customProps: () => {
            const ctx = tenancy.get();
            return {
              ...(ctx?.gymId ? { gymId: ctx.gymId } : {}),
              ...(ctx?.userId ? { userId: ctx.userId } : {}),
            };
          },
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'req.body.password',
              'req.body.refreshToken',
            ],
            censor: '[REDACTED]',
          },
          transport:
            !config.isProduction && !config.isTest
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
        },
      }),
    }),
  ],
  exports: [LoggerModule],
})
export class LoggingModule {}
