import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AppError } from '../../domain/errors.js';

const STATUS_TITLES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
};

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId =
      (request.headers['x-correlation-id'] as string | undefined) ?? undefined;
    const instance = request.originalUrl || request.url;

    const { status, code, detail, errors } = this.extractError(exception);

    if (status >= 500) {
      this.logger.error(
        { err: exception, correlationId, instance, code },
        detail,
      );
    }

    const body = {
      type: `https://httpstatuses.com/${status}`,
      title: STATUS_TITLES[status] ?? 'Error',
      status,
      detail,
      code,
      instance,
      ...(correlationId ? { correlationId } : {}),
      ...(errors !== undefined ? { errors } : {}),
    };

    response.status(status).type('application/problem+json').json(body);
  }

  private extractError(exception: unknown): {
    status: number;
    code: string;
    detail: string;
    errors?: unknown;
  } {
    if (exception instanceof AppError) {
      return {
        status: exception.status,
        code: exception.code,
        detail: exception.message,
        errors: exception.details,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'object' && res !== null) {
        const record = res as Record<string, unknown>;
        const detail =
          typeof record.message === 'string'
            ? record.message
            : Array.isArray(record.message)
              ? record.message.join('; ')
              : exception.message;
        const code =
          typeof record.code === 'string'
            ? record.code
            : status === 400 || status === 422
              ? 'VALIDATION_ERROR'
              : `HTTP_${status}`;
        return {
          status,
          code,
          detail,
          errors: record.errors ?? (Array.isArray(record.message) ? record.message : undefined),
        };
      }

      return {
        status,
        code: `HTTP_${status}`,
        detail: typeof res === 'string' ? res : exception.message,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      detail: 'An unexpected error occurred',
    };
  }
}
