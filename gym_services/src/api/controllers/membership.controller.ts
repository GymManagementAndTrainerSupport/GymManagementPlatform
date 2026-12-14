import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MembershipService } from '@app/application';
import { Public } from '../auth/auth.decorators.js';

@ApiTags('Membership')
@Controller('membership')
export class MembershipController {
  constructor(private readonly membershipService: MembershipService) {}

  @Public()
  @Get()
  getHello(): string {
    return this.membershipService.getHello();
  }
}
