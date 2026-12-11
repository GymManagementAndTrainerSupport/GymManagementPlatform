import { Test, TestingModule } from '@nestjs/testing';
import { AccountController } from './presentation/account.controller.js';
import { AccountService } from './application/account.service.js';

describe('AccountController', () => {
  let controller: AccountController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AccountController],
      providers: [AccountService],
    }).compile();

    controller = app.get<AccountController>(AccountController);
  });

  it('should return account module status', () => {
    expect(controller.getStatus()).toEqual({ module: 'account', status: 'ready' });
  });
});
