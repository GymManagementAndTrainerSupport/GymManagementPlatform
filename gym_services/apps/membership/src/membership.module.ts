import { Module } from '@nestjs/common';
import { MembershipController } from './membership.controller.js';
import { MembershipService } from './membership.service.js';

@Module({
  imports: [],
  controllers: [MembershipController],
  providers: [MembershipService],
})
export class MembershipModule {}
