import { Test, TestingModule } from '@nestjs/testing';
import { listingController } from './listing.controller';
import { listingService } from './listing.service';

describe('listingController', () => {
  let controller: listingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [listingController],
      providers: [listingService],
    }).compile();

    controller = module.get<listingController>(listingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

