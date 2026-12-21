import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import type {
  CartLine,
  CartMergeResult,
  CommerceRepository,
  StoredOrder,
} from './commerce.repository';

export class InMemoryCommerceRepository implements CommerceRepository {
  private readonly carts = new Map<number, CartLine[]>();

  getCart(customerId: number): Promise<CartLine[]> {
    return Promise.resolve(
      (this.carts.get(customerId) ?? []).map((item) => ({ ...item })),
    );
  }

  saveCart(customerId: number, items: CartLine[]): Promise<CartLine[]> {
    const saved = items.map((item) => ({ ...item }));
    this.carts.set(customerId, saved);
    return Promise.resolve(saved);
  }

  async mergeCart(
    customerId: number,
    guestItems: CartLine[],
  ): Promise<CartMergeResult> {
    const current = await this.getCart(customerId);
    const merged = new Map(
      current.map((item) => [item.productId, item.quantity]),
    );
    for (const item of guestItems) {
      merged.set(
        item.productId,
        Math.min(
          Number.MAX_SAFE_INTEGER,
          (merged.get(item.productId) ?? 0) + item.quantity,
        ),
      );
    }
    const items = [...merged].map(([productId, quantity]) => ({
      productId,
      quantity,
    }));
    await this.saveCart(customerId, items);
    return { items, omittedProductIds: [] };
  }

  checkout(): Promise<StoredOrder> {
    return Promise.reject(
      new BadRequestException(
        'Checkout nije dostupan u memorijskom testnom repozitoriju.',
      ),
    );
  }

  getOrders(_user: PublicUser): Promise<StoredOrder[]> {
    return Promise.resolve([]);
  }

  cancelOrder(): Promise<StoredOrder> {
    return Promise.reject(new NotFoundException('Narudžba nije pronađena.'));
  }
}
