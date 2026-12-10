import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { ApiOkResponseSchema } from '@app/common';
import { Public } from '@app/auth';
import { AccountService } from '../application/account.service.js';

const ModuleStatusSchema = z.object({
  module: z.string().meta({ example: 'account' }),
  status: z.string().meta({ example: 'ready' }),
});

class ModuleStatusDto extends createZodDto(ModuleStatusSchema) {}

@ApiTags('Account')
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Public()
  @Get('status')
  @ApiOkResponseSchema(ModuleStatusDto, 'Account module status')
  getStatus(): ModuleStatusDto {
    return this.accountService.getStatus();
  }
}
