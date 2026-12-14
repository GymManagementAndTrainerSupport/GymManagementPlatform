import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GymService } from '@app/application';
import { ModuleStatusDto } from '@app/contracts';
import { Public } from '../auth/auth.decorators.js';
import { ApiOkResponseSchema } from '../common/api-responses.decorator.js';

@ApiTags('Gym')
@Controller('gym')
export class GymController {
  constructor(private readonly gymService: GymService) {}

  @Public()
  @Get('status')
  @ApiOkResponseSchema(ModuleStatusDto, 'Gym module status')
  getStatus(): ModuleStatusDto {
    return this.gymService.getStatus();
  }
}
