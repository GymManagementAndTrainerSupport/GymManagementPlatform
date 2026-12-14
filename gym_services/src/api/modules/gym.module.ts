import { Module } from '@nestjs/common';
import { GymService } from '@app/application';
import { GymController } from '../controllers/gym.controller.js';

@Module({
  controllers: [GymController],
  providers: [GymService],
  exports: [GymService],
})
export class GymModule {}
