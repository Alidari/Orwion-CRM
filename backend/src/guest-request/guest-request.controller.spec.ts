import { Test, TestingModule } from '@nestjs/testing';
import { GuestRequestController } from './guest-request.controller';

describe('GuestRequestController', () => {
  let controller: GuestRequestController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GuestRequestController],
    }).compile();

    controller = module.get<GuestRequestController>(GuestRequestController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
