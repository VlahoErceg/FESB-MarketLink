import { ListingsService } from './listings.service';
import { InMemoryListingsRepository } from './in-memory-listings.repository';
import type { PublicUser } from '../auth/auth.types';
import { ForbiddenException } from '@nestjs/common';

describe('ListingsService', () => {
  const repository = new InMemoryListingsRepository();
  const service = new ListingsService(repository);
  const seller: PublicUser = {
    id: 2,
    email: 'seller@marketlink.test',
    firstName: 'Demo',
    lastName: 'Seller',
    roles: ['seller'],
  };
  const otherSeller: PublicUser = {
    ...seller,
    id: 4,
    email: 'other-seller@marketlink.test',
  };

  beforeEach(async () => {
    for (const listing of await repository.findAll()) {
      await repository.remove(listing.id);
    }
  });

  it('assigns ownership to the creating seller', async () => {
    const listing = await service.create(
      {
        title: 'Used chair',
        description: 'Good condition',
        price: 20,
        categoryId: 1,
        location: 'Split',
      },
      seller,
    );

    expect(listing.sellerId).toBe(seller.id);
  });

  it('prevents a seller from updating or deleting another seller’s listing', async () => {
    const listing = await service.create(
      {
        title: 'Used chair',
        description: 'Good condition',
        price: 20,
        categoryId: 1,
        location: 'Split',
      },
      seller,
    );

    await expect(
      service.update(listing.id, { title: 'Taken over' }, otherSeller),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.remove(listing.id, otherSeller),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows administrators to manage another seller’s listing', async () => {
    const listing = await service.create(
      {
        title: 'Used chair',
        description: 'Good condition',
        price: 20,
        categoryId: 1,
        location: 'Split',
      },
      seller,
    );
    const admin: PublicUser = {
      ...seller,
      id: 3,
      email: 'admin@marketlink.test',
      roles: ['admin'],
    };

    await expect(
      service.update(listing.id, { title: 'Admin edit' }, admin),
    ).resolves.toMatchObject({ title: 'Admin edit', sellerId: seller.id });
  });
});
