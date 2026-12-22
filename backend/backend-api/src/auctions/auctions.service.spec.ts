import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import { InMemoryAuctionsRepository } from './in-memory-auctions.repository';
import { AuctionsService } from './auctions.service';

describe('AuctionsService', () => {
  const seller: PublicUser = {
    id: 1,
    email: 'seller@example.test',
    firstName: 'Demo',
    lastName: 'Seller',
    roles: ['seller'],
  };
  const buyer: PublicUser = {
    id: 2,
    email: 'buyer@example.test',
    firstName: 'Demo',
    lastName: 'Buyer',
    roles: ['buyer'],
  };
  const service = new AuctionsService(new InMemoryAuctionsRepository());

  it('rejects buy-now prices below the starting price', () => {
    expect(() =>
      service.create(seller, {
        title: 'Camera',
        description: '',
        categoryId: 1,
        location: 'Split',
        condition: 'Dobro',
        durationDays: 1,
        startingPrice: 20,
        buyNowPrice: 19,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects auction fields that become empty after trimming', () => {
    expect(() =>
      service.create(seller, {
        title: '   ',
        description: '',
        categoryId: 1,
        location: 'Split',
        condition: 'Dobro',
        durationDays: 1,
      }),
    ).toThrow(BadRequestException);
  });

  it('allows auction creation only for sellers and bids only from buyers', () => {
    const input = {
      title: 'Camera',
      description: '',
      categoryId: 1,
      location: 'Split',
      condition: 'Dobro',
      durationDays: 1 as const,
    };
    expect(() => service.create(buyer, input)).toThrow(ForbiddenException);
    expect(() => service.placeBid(1, seller, 1)).toThrow(ForbiddenException);
  });
});
