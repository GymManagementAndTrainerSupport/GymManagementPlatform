import { Controller, Get } from '@nestjs/common';
import { IdentityService } from './identity.service.js';

@Controller('identity')
export class IdentityController {
  constructor(private readonly identityService: IdentityService) {}

  @Get()
  getHello(): string {
    return this.identityService.getHello();
  }
}

