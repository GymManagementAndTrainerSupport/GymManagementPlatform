import { Module } from '@nestjs/common';
import { GymController } from './presentation/gym.controller.js';
import { GymService } from './application/gym.service.js';

@Module({
  imports: [],
  controllers: [GymController],
  providers: [GymService],
  exports: [GymService],
})
export class GymModule {}
