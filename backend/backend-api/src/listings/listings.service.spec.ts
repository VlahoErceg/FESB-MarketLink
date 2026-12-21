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
    for (const listing of await repository.findForManagement()) {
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
    await expect(service.findAll()).resolves.toMatchObject([
      { id: listing.id, status: 'ACTIVE' },
    ]);
  });

  it('stores stock and condition and updates listing visibility', async () => {
    const listing = await service.create(
      {
        title: 'Used chair',
        description: 'Good condition',
        price: 20,
        categoryId: 1,
        location: 'Split',
        stockQuantity: 3,
        condition: 'Vrlo dobro',
      },
      seller,
    );

    expect(listing).toMatchObject({
      stockQuantity: 3,
      condition: 'Vrlo dobro',
      status: 'ACTIVE',
    });

    const hidden = await service.update(
      listing.id,
      { stockQuantity: 2, status: 'INACTIVE' },
      seller,
    );
    expect(hidden).toMatchObject({
      stockQuantity: 2,
      status: 'INACTIVE',
    });
    await expect(service.findAll()).resolves.toEqual([]);
    await expect(service.findForManagement(seller)).resolves.toMatchObject([
      { id: listing.id, status: 'INACTIVE' },
    ]);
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
