import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { ApiOkResponseSchema } from '@app/common';
import { Public } from '@app/auth';
import { GymService } from '../application/gym.service.js';

const GymStatusSchema = z.object({
  module: z.string().meta({ example: 'gym' }),
  status: z.string().meta({ example: 'ready' }),
});

class GymStatusDto extends createZodDto(GymStatusSchema) {}

@ApiTags('Gym')
@Controller('gym')
export class GymController {
  constructor(private readonly gymService: GymService) {}

  @Public()
  @Get('status')
  @ApiOkResponseSchema(GymStatusDto, 'Gym module status')
  getStatus(): GymStatusDto {
    return this.gymService.getStatus();
  }
}
