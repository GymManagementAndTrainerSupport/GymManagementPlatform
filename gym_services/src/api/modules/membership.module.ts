import { Module } from '@nestjs/common';
import { MembershipService } from '@app/application';
import { MembershipController } from '../controllers/membership.controller.js';

@Module({
  controllers: [MembershipController],
  providers: [MembershipService],
  exports: [MembershipService],
})
export class MembershipModule {}
