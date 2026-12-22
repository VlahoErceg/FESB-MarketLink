import { jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import {
  type CartLine,
  type CommerceRepository,
  type StoredOrder,
} from './commerce.repository';
import { CommerceService } from './commerce.service';

describe('CommerceService', () => {
  const buyer: PublicUser = {
    id: 8,
    email: 'buyer@marketlink.test',
    firstName: 'Demo',
    lastName: 'Buyer',
    roles: ['buyer'],
  };
  const seller: PublicUser = {
    ...buyer,
    id: 9,
    email: 'seller@marketlink.test',
    roles: ['seller'],
  };
  const order: StoredOrder = {
    id: 42,
    buyerId: buyer.id,
    buyerName: 'Demo Buyer',
    createdAt: new Date().toISOString(),
    total: 25,
    shippingAddress: 'Split',
    status: 'CONFIRMED',
    items: [],
  };
  const repository: jest.Mocked<CommerceRepository> = {
    getCart: jest.fn<Promise<CartLine[]>, [number]>(),
    saveCart: jest.fn<Promise<CartLine[]>, [number, CartLine[]]>(),
    mergeCart: jest.fn(),
    checkout: jest.fn(),
    getOrders: jest.fn(),
    cancelOrder: jest.fn(),
  };
  const service = new CommerceService(repository);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses the authenticated buyer and trimmed address for checkout', async () => {
    repository.checkout.mockResolvedValue(order);

    await expect(
      service.checkout(buyer, '  Split  ', 'attempt-42'),
    ).resolves.toBe(order);
    expect(repository.checkout).toHaveBeenCalledWith(
      buyer.id,
      'Split',
      'attempt-42',
    );
  });

  it('rejects checkout for accounts without the buyer role', async () => {
    expect(() => service.checkout(seller, 'Split', 'attempt-43')).toThrow(
      ForbiddenException,
    );
    expect(repository.checkout).not.toHaveBeenCalled();
  });

  it('rejects whitespace-only shipping addresses', () => {
    expect(() => service.checkout(buyer, '     ', 'attempt-44')).toThrow(
      'Adresa dostave',
    );
    expect(repository.checkout).not.toHaveBeenCalled();
  });
});
