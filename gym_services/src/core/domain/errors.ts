export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const Errors = {
  badRequest(message: string, code = 'BAD_REQUEST', details?: unknown): AppError {
    return new AppError(code, 400, message, details);
  },

  unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED'): AppError {
    return new AppError(code, 401, message);
  },

  forbidden(message = 'Insufficient permissions', code = 'FORBIDDEN'): AppError {
    return new AppError(code, 403, message);
  },

  notFound(entity: string, id?: string, code = 'NOT_FOUND'): AppError {
    const suffix = id ? ` (${id})` : '';
    return new AppError(code, 404, `${entity} not found${suffix}`);
  },

  conflict(message: string, code = 'CONFLICT', details?: unknown): AppError {
    return new AppError(code, 409, message, details);
  },

  unprocessable(message: string, code = 'UNPROCESSABLE_ENTITY', details?: unknown): AppError {
    return new AppError(code, 422, message, details);
  },

  tooManyRequests(message = 'Too many requests', code = 'RATE_LIMIT_EXCEEDED'): AppError {
    return new AppError(code, 429, message);
  },

  internal(message = 'Internal server error', code = 'INTERNAL_ERROR'): AppError {
    return new AppError(code, 500, message);
  },

  serviceUnavailable(message = 'Service temporarily unavailable', code = 'SERVICE_UNAVAILABLE'): AppError {
    return new AppError(code, 503, message);
  },
} as const;
