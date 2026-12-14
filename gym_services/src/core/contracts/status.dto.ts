import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const ModuleStatusSchema = z.object({
  module: z.string().meta({ example: 'account' }),
  status: z.string().meta({ example: 'ready' }),
});

export class ModuleStatusDto extends createZodDto(ModuleStatusSchema) {}
