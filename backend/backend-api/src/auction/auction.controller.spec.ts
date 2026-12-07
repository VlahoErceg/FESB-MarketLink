import { Test, TestingModule } from '@nestjs/testing';
import { auctionController } from './auction.controller';
import { auctionervice } from './auction.service';

describe('auctionController', () => {
  let controller: auctionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [auctionController],
      providers: [auctionervice],
    }).compile();

    controller = module.get<auctionController>(auctionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});


