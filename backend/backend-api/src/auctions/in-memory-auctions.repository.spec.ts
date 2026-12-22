import { BadRequestException, ConflictException } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import { InMemoryAuctionsRepository } from './in-memory-auctions.repository';

describe('InMemoryAuctionsRepository', () => {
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

  it('requires 5% bid increments rounded up to cents', async () => {
    const repository = new InMemoryAuctionsRepository();
    const auction = await repository.create(seller, {
      title: 'Camera',
      description: '',
      categoryId: 1,
      location: 'Split',
      condition: 'Dobro',
      durationDays: 1,
      startingPrice: 10,
    });

    await repository.placeBid(auction.id, buyer, 10);
    await expect(repository.placeBid(auction.id, seller, 10.5)).rejects.toThrow(
      'vlastitoj aukciji',
    );
    await expect(repository.placeBid(auction.id, buyer, 10.49)).rejects.toThrow(
      BadRequestException,
    );
    await expect(repository.placeBid(auction.id, buyer, 10.5)).resolves.toMatchObject({
      bid: 10.5,
      bids: 2,
      minimumIncrement: 0.53,
    });
  });

  it('allows buy-now only before the first bid and replays its idempotent order', async () => {
    const repository = new InMemoryAuctionsRepository();
    const auction = await repository.create(seller, {
      title: 'Camera',
      description: '',
      categoryId: 1,
      location: 'Split',
      condition: 'Dobro',
      durationDays: 1,
      startingPrice: 10,
      buyNowPrice: 25,
    });
    await repository.placeBid(auction.id, buyer, 10);
    await expect(
      repository.buyNow(auction.id, buyer, 'Split, Ulica 1', 'bid-first'),
    ).rejects.toThrow(ConflictException);

    const secondAuction = await repository.create(seller, {
      title: 'Chair',
      description: '',
      categoryId: 1,
      location: 'Split',
      condition: 'Dobro',
      durationDays: 1,
      buyNowPrice: 25,
    });
    const order = await repository.buyNow(
      secondAuction.id,
      buyer,
      'Split, Ulica 1',
      'buy-now-once',
    );
    await expect(
      repository.buyNow(
        secondAuction.id,
        buyer,
        'Split, Ulica 1',
        'buy-now-once',
      ),
    ).resolves.toEqual(order);
    expect(order.total).toBe(25);
  });
});
