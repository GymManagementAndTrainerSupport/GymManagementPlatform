import { Module } from '@nestjs/common';
import { AccountController } from './presentation/account.controller.js';
import { AccountService } from './application/account.service.js';

@Module({
  imports: [],
  controllers: [AccountController],
  providers: [AccountService],
  exports: [AccountService],
})
export class AccountModule {}
