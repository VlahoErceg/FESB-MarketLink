import type { PublicUser } from '../auth/auth.types';

export const COMMERCE_REPOSITORY = Symbol('COMMERCE_REPOSITORY');

export interface CartLine {
  productId: number;
  quantity: number;
}

export interface CartMergeResult {
  items: CartLine[];
  omittedProductIds: number[];
}

export interface StoredOrderItem {
  productId: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  sellerId: number;
  seller: string;
}

export interface StoredOrder {
  id: number;
  buyerId: number;
  buyerName: string;
  createdAt: string;
  total: number;
  shippingAddress: string;
  status: string;
  items: StoredOrderItem[];
}

export interface CommerceRepository {
  getCart(customerId: number): Promise<CartLine[]>;
  saveCart(customerId: number, items: CartLine[]): Promise<CartLine[]>;
  mergeCart(
    customerId: number,
    guestItems: CartLine[],
  ): Promise<CartMergeResult>;
  checkout(
    customerId: number,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<StoredOrder>;
  getOrders(user: PublicUser): Promise<StoredOrder[]>;
  cancelOrder(orderId: number, user: PublicUser): Promise<StoredOrder>;
}
