import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { TenancyService } from '../../tenancy.service.js';

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(private readonly tenancy: TenancyService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const headerId = req.headers['x-correlation-id'];
    const correlationId =
      typeof headerId === 'string' && headerId.length > 0
        ? headerId
        : randomUUID();

    res.setHeader('x-correlation-id', correlationId);

    this.tenancy.run({ correlationId }, () => {
      next();
    });
  }
}
