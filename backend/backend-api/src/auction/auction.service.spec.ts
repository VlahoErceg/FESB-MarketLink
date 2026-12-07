import { Test, TestingModule } from '@nestjs/testing';
import { auctionervice } from './auction.service';

describe('auctionervice', () => {
  let service: auctionervice;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [auctionervice],
    }).compile();

    service = module.get<auctionervice>(auctionervice);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});


