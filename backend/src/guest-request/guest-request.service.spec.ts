import { Test, TestingModule } from '@nestjs/testing';
import { GuestRequestService } from './guest-request.service';

describe('GuestRequestService', () => {
  let service: GuestRequestService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GuestRequestService],
    }).compile();

    service = module.get<GuestRequestService>(GuestRequestService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
