import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import {
  COMMERCE_REPOSITORY,
  type CartLine,
  type CartMergeResult,
  type CommerceRepository,
  type StoredOrder,
} from './commerce.repository';

@Injectable()
export class CommerceService {
  constructor(
    @Inject(COMMERCE_REPOSITORY)
    private readonly commerce: CommerceRepository,
  ) {}

  getCart(user: PublicUser): Promise<CartLine[]> {
    return this.commerce.getCart(this.requireAccount(user));
  }

  saveCart(user: PublicUser, items: CartLine[]): Promise<CartLine[]> {
    return this.commerce.saveCart(this.requireAccount(user), items);
  }

  mergeCart(
    user: PublicUser,
    guestItems: CartLine[],
  ): Promise<CartMergeResult> {
    return this.commerce.mergeCart(this.requireAccount(user), guestItems);
  }

  checkout(
    user: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<StoredOrder> {
    if (!user.roles.includes('buyer')) {
      throw new ForbiddenException('Kupnju može predati samo kupac.');
    }
    const normalizedAddress = shippingAddress.trim();
    if (normalizedAddress.length < 5) {
      throw new BadRequestException(
        'Adresa dostave mora sadržavati barem 5 znakova.',
      );
    }

    return this.commerce.checkout(user.id, normalizedAddress, idempotencyKey);
  }

  getOrders(user: PublicUser): Promise<StoredOrder[]> {
    if (
      !user.roles.includes('buyer') &&
      !user.roles.includes('seller') &&
      !user.roles.includes('admin')
    ) {
      throw new ForbiddenException('Pregled narudžbi nije dopušten.');
    }
    return this.commerce.getOrders(user);
  }

  cancelOrder(orderId: number, user: PublicUser): Promise<StoredOrder> {
    if (!user.roles.includes('buyer') && !user.roles.includes('admin')) {
      throw new ForbiddenException('Otkazivanje narudžbe nije dopušteno.');
    }
    if (!Number.isSafeInteger(orderId) || orderId < 1) {
      throw new BadRequestException('Neispravan broj narudžbe.');
    }
    return this.commerce.cancelOrder(orderId, user);
  }

  private requireAccount(user: PublicUser): number {
    if (!user.roles.length) {
      throw new ForbiddenException('Za košaricu se prijavi u svoj račun.');
    }
    return user.id;
  }
}
