import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AccountService } from '@app/application';
import { ModuleStatusDto } from '@app/contracts';
import { Public } from '../auth/auth.decorators.js';
import { ApiOkResponseSchema } from '../common/api-responses.decorator.js';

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
