import { Test, TestingModule } from '@nestjs/testing';
import { GymController } from './presentation/gym.controller.js';
import { GymService } from './application/gym.service.js';

describe('GymController', () => {
  let controller: GymController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [GymController],
      providers: [GymService],
    }).compile();

    controller = app.get<GymController>(GymController);
  });

  it('should return gym module status', () => {
    expect(controller.getStatus()).toEqual({ module: 'gym', status: 'ready' });
  });
});
