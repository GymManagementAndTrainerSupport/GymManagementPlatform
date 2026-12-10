import { applyDecorators, Type } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import {
  createPaginatedResponseDto,
  ProblemDetailsDto,
} from '../dto/api-response.dto.js';

export function ApiStandardErrors() {
  return applyDecorators(
    ApiBadRequestResponse({ type: ProblemDetailsDto, description: 'Bad request' }),
    ApiUnauthorizedResponse({ type: ProblemDetailsDto, description: 'Unauthorized' }),
    ApiForbiddenResponse({ type: ProblemDetailsDto, description: 'Forbidden' }),
    ApiNotFoundResponse({ type: ProblemDetailsDto, description: 'Resource not found' }),
    ApiUnprocessableEntityResponse({ type: ProblemDetailsDto, description: 'Validation error' }),
    ApiInternalServerErrorResponse({ type: ProblemDetailsDto, description: 'Internal server error' }),
  );
}

export function ApiOkResponseSchema<TModel extends Type<unknown>>(
  model: TModel,
  description = 'Success',
) {
  return applyDecorators(
    ApiOkResponse({ type: model, description }),
    ApiStandardErrors(),
  );
}

export function ApiCreatedResponseSchema<TModel extends Type<unknown>>(
  model: TModel,
  description = 'Created',
) {
  return applyDecorators(
    ApiCreatedResponse({ type: model, description }),
    ApiStandardErrors(),
  );
}

export function ApiPaginatedResponse<TSchema extends z.ZodType>(
  itemSchema: TSchema,
  name: string,
  description = 'Paginated list',
) {
  return applyDecorators(
    ApiOkResponse({
      type: createPaginatedResponseDto(itemSchema, name),
      description,
    }),
    ApiStandardErrors(),
  );
}
