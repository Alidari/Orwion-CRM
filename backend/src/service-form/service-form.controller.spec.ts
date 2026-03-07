import { Test, TestingModule } from '@nestjs/testing';
import { ServiceFormController } from './service-form.controller';

describe('ServiceFormController', () => {
  let controller: ServiceFormController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ServiceFormController],
    }).compile();

    controller = module.get<ServiceFormController>(ServiceFormController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
