import { Test, TestingModule } from '@nestjs/testing';
import { ServiceFormService } from './service-form.service';

describe('ServiceFormService', () => {
  let service: ServiceFormService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ServiceFormService],
    }).compile();

    service = module.get<ServiceFormService>(ServiceFormService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
