import { Module } from '@nestjs/common';
import { AccountService } from '@app/application';
import { AccountController } from '../controllers/account.controller.js';

@Module({
  controllers: [AccountController],
  providers: [AccountService],
  exports: [AccountService],
})
export class AccountModule {}
