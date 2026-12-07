import { Test, TestingModule } from '@nestjs/testing';
import { listingService } from './listing.service';

describe('listingService', () => {
  let service: listingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [listingService],
    }).compile();

    service = module.get<listingService>(listingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

