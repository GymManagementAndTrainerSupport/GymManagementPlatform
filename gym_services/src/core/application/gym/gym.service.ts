import { Injectable } from '@nestjs/common';

@Injectable()
export class GymService {
  getStatus(): { module: string; status: string } {
    return { module: 'gym', status: 'ready' };
  }
}
