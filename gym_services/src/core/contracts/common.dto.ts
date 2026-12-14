import { Type } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const ProblemDetailsSchema = z.object({
  type: z.string().meta({ example: 'https://httpstatuses.com/400' }),
  title: z.string().meta({ example: 'Bad Request' }),
  status: z.number().int().meta({ example: 400 }),
  detail: z.string().meta({ example: 'Validation failed' }),
  code: z.string().meta({ example: 'VALIDATION_ERROR' }),
  instance: z.string().meta({ example: '/api/v1/account/login' }),
  correlationId: z.string().optional(),
  errors: z.unknown().optional(),
});

export class ProblemDetailsDto extends createZodDto(ProblemDetailsSchema) {}

export const MessageResponseSchema = z.object({
  message: z.string().meta({ example: 'Operation completed successfully' }),
});

export class MessageResponseDto extends createZodDto(MessageResponseSchema) {}

export const PaginationMetaSchema = z.object({
  page: z.number().int().min(1).meta({ example: 1 }),
  limit: z.number().int().min(1).meta({ example: 20 }),
  total: z.number().int().min(0).meta({ example: 100 }),
  totalPages: z.number().int().min(0).meta({ example: 5 }),
});

export class PaginationMetaDto extends createZodDto(PaginationMetaSchema) {}

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export class PaginationQueryDto extends createZodDto(PaginationQuerySchema) {}

export function createPaginatedResponseDto<TSchema extends z.ZodType>(
  itemSchema: TSchema,
  name: string,
): Type<{ data: z.infer<TSchema>[]; meta: z.infer<typeof PaginationMetaSchema> }> {
  const paginatedSchema = z.object({
    data: z.array(itemSchema),
    meta: PaginationMetaSchema,
  });

  class PaginatedResponseDto extends createZodDto(paginatedSchema) {}

  Object.defineProperty(PaginatedResponseDto, 'name', {
    value: `Paginated${name}ResponseDto`,
  });

  return PaginatedResponseDto as Type<{
    data: z.infer<TSchema>[];
    meta: z.infer<typeof PaginationMetaSchema>;
  }>;
}
