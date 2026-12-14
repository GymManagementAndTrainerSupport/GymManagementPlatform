import { Injectable } from '@nestjs/common';

@Injectable()
export class AccountService {
  getStatus(): { module: string; status: string } {
    return { module: 'account', status: 'ready' };
  }
}
