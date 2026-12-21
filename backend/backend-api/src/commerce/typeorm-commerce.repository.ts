import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import type { PublicUser } from '../auth/auth.types';
import type {
  CartLine,
  CartMergeResult,
  CommerceRepository,
  StoredOrder,
  StoredOrderItem,
} from './commerce.repository';

type CartRow = {
  cartId: number;
};

type ProductRow = {
  id: number;
  name: string;
  sellerId: number;
  sellerFirstName: string;
  sellerLastName: string;
  category: string;
  price: string | null;
  stockQuantity: number;
  status: string;
  saleType: string;
};

type OrderRow = {
  orderId: number;
  buyerId: number;
  buyerFirstName: string;
  buyerLastName: string;
  createdAt: Date | string;
  total: string;
  shippingAddress: string;
  status: string;
  productId: number;
  productName: string;
  category: string;
  price: string;
  quantity: number;
  sellerId: number;
  sellerFirstName: string;
  sellerLastName: string;
};

type ExistingPaymentRow = {
  orderId: number;
  customerId: number;
};

type ExistingOrderRow = {
  customerId: number;
  status: string;
  canCancel: boolean;
};

@Injectable()
export class TypeOrmCommerceRepository implements CommerceRepository {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async getCart(customerId: number): Promise<CartLine[]> {
    const rows = (await this.dataSource.query(
      `SELECT item.product_id AS "productId", item.quantity AS "quantity"
       FROM public.carts cart
       JOIN public.cart_items item ON item.cart_id = cart.cart_id
       WHERE cart.customer_id = $1
       ORDER BY item.added_at, item.cart_item_id`,
      [customerId],
    )) as CartLine[];
    return rows;
  }

  async saveCart(customerId: number, items: CartLine[]): Promise<CartLine[]> {
    this.assertUniqueItems(items);
    return this.dataSource.transaction(async (manager) => {
      const cartId = await this.getOrCreateLockedCart(manager, customerId);
      const products = await this.lockProducts(
        manager,
        items.map((item) => item.productId),
      );
      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );

      for (const item of items) {
        const product = productsById.get(item.productId);
        if (
          !product ||
          product.saleType !== 'FIXED_PRICE' ||
          product.status !== 'ACTIVE' ||
          product.price === null
        ) {
          throw new ConflictException(
            `Artikl #${item.productId} više nije dostupan za kupnju.`,
          );
        }
        if (item.quantity > product.stockQuantity) {
          throw this.insufficientStock(product.name, product.stockQuantity);
        }
      }

      await this.replaceCartItems(manager, cartId, items);
      return items.map((item) => ({ ...item }));
    });
  }

  async mergeCart(
    customerId: number,
    guestItems: CartLine[],
  ): Promise<CartMergeResult> {
    this.assertUniqueItems(guestItems);
    return this.dataSource.transaction(async (manager) => {
      const cartId = await this.getOrCreateLockedCart(manager, customerId);
      const currentItems = await this.getCartForCartId(manager, cartId);
      const allProductIds = [
        ...new Set([
          ...currentItems.map((item) => item.productId),
          ...guestItems.map((item) => item.productId),
        ]),
      ];
      const products = await this.lockProducts(manager, allProductIds);
      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );
      const currentById = new Map(
        currentItems.map((item) => [item.productId, item.quantity]),
      );
      const guestById = new Map(
        guestItems.map((item) => [item.productId, item.quantity]),
      );
      const items: CartLine[] = [];
      const omittedProductIds: number[] = [];

      for (const productId of allProductIds) {
        const product = productsById.get(productId);
        const combinedQuantity =
          (currentById.get(productId) ?? 0) + (guestById.get(productId) ?? 0);
        if (
          !product ||
          product.saleType !== 'FIXED_PRICE' ||
          product.status !== 'ACTIVE' ||
          product.price === null ||
          product.stockQuantity === 0
        ) {
          omittedProductIds.push(productId);
          continue;
        }

        const quantity = Math.min(combinedQuantity, product.stockQuantity);
        if (quantity < combinedQuantity) omittedProductIds.push(productId);
        if (quantity > 0) items.push({ productId, quantity });
      }

      await this.replaceCartItems(manager, cartId, items);
      return { items, omittedProductIds };
    });
  }

  async checkout(
    customerId: number,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<StoredOrder> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [idempotencyKey],
      );
      const existingPayments = (await manager.query(
        `SELECT payment.order_id AS "orderId",
                order_row.customer_id AS "customerId"
         FROM public.payments payment
         JOIN public.orders order_row ON order_row.order_id = payment.order_id
         WHERE payment.idempotency_key = $1
         FOR UPDATE OF payment`,
        [idempotencyKey],
      )) as ExistingPaymentRow[];

      if (existingPayments.length) {
        const existing = existingPayments[0];
        if (existing.customerId !== customerId) {
          throw new ConflictException('Ključ plaćanja već je iskorišten.');
        }
        const existingOrder = await this.findOrder(manager, existing.orderId);
        if (!existingOrder) {
          throw new NotFoundException('Narudžba nije pronađena.');
        }
        return existingOrder;
      }

      const cartId = await this.getLockedCart(manager, customerId);
      if (cartId === undefined) {
        throw new BadRequestException('Košarica je prazna.');
      }
      const cartItems = await this.getCartForCartId(manager, cartId);
      if (!cartItems.length) {
        throw new BadRequestException('Košarica je prazna.');
      }

      const products = await this.lockProducts(
        manager,
        cartItems.map((item) => item.productId),
      );
      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );
      let totalCents = 0;
      const orderItems: Array<{
        cartLine: CartLine;
        product: ProductRow;
        unitPriceCents: number;
        subtotalCents: number;
      }> = [];

      for (const cartLine of cartItems) {
        const product = productsById.get(cartLine.productId);
        if (
          !product ||
          product.saleType !== 'FIXED_PRICE' ||
          product.status !== 'ACTIVE' ||
          product.price === null
        ) {
          throw new ConflictException(
            `Artikl #${cartLine.productId} više nije dostupan za kupnju.`,
          );
        }
        if (cartLine.quantity > product.stockQuantity) {
          throw this.insufficientStock(product.name, product.stockQuantity);
        }

        const unitPriceCents = Math.round(Number(product.price) * 100);
        const subtotalCents = unitPriceCents * cartLine.quantity;
        totalCents += subtotalCents;
        orderItems.push({
          cartLine,
          product,
          unitPriceCents,
          subtotalCents,
        });
      }

      const orderRows = (await manager.query(
        `INSERT INTO public.orders
           (customer_id, status, total_amount, shipping_address)
         VALUES ($1, 'CONFIRMED', $2, $3)
         RETURNING order_id AS "orderId"`,
        [customerId, (totalCents / 100).toFixed(2), shippingAddress],
      )) as Array<{ orderId: number }>;
      const orderId = orderRows[0].orderId;
      const sellerOrderIds = new Map<number, number>();

      for (const item of orderItems) {
        let sellerOrderId = sellerOrderIds.get(item.product.sellerId);
        if (sellerOrderId === undefined) {
          const sellerOrderRows = (await manager.query(
            `INSERT INTO public.seller_orders (order_id, seller_id)
             VALUES ($1, $2)
             RETURNING seller_order_id AS "sellerOrderId"`,
            [orderId, item.product.sellerId],
          )) as Array<{ sellerOrderId: number }>;
          sellerOrderId = sellerOrderRows[0].sellerOrderId;
          sellerOrderIds.set(item.product.sellerId, sellerOrderId);
        }

        await manager.query(
          `INSERT INTO public.order_items
             (product_id, quantity, unit_price, subtotal, seller_order_id)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            item.product.id,
            item.cartLine.quantity,
            (item.unitPriceCents / 100).toFixed(2),
            (item.subtotalCents / 100).toFixed(2),
            sellerOrderId,
          ],
        );

        const updatedProducts = (await manager.query(
          `UPDATE public.products
           SET stock_quantity = stock_quantity - $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE product_id = $2 AND stock_quantity >= $1
           RETURNING product_id`,
          [item.cartLine.quantity, item.product.id],
        )) as Array<{ product_id: number }>;
        if (!updatedProducts.length) {
          throw this.insufficientStock(
            item.product.name,
            item.product.stockQuantity,
          );
        }
      }

      await manager.query(
        `INSERT INTO public.payments
           (order_id, amount, payment_method, status, idempotency_key)
         VALUES ($1, $2, 'simulated', 'SUCCEEDED', $3)`,
        [orderId, (totalCents / 100).toFixed(2), idempotencyKey],
      );
      await manager.query('DELETE FROM public.cart_items WHERE cart_id = $1', [
        cartId,
      ]);
      await manager.query(
        'UPDATE public.carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = $1',
        [cartId],
      );

      const order = await this.findOrder(manager, orderId);
      if (!order)
        throw new NotFoundException('Stvorena narudžba nije pronađena.');
      return order;
    });
  }

  async getOrders(user: PublicUser): Promise<StoredOrder[]> {
    const parameters: number[] = [];
    let userFilter = '';
    if (!user.roles.includes('admin')) {
      parameters.push(user.id);
      userFilter = user.roles.includes('seller')
        ? 'AND seller_order.seller_id = $1'
        : 'AND order_row.customer_id = $1';
    }

    const rows = (await this.dataSource.query(
      `${this.orderQuery()}
       ${userFilter}
       ORDER BY order_row.created_at DESC, order_row.order_id DESC,
                order_item.order_item_id`,
      parameters,
    )) as OrderRow[];
    return this.mapOrders(rows);
  }

  async cancelOrder(orderId: number, user: PublicUser): Promise<StoredOrder> {
    return this.dataSource.transaction(async (manager) => {
      const orderRows = (await manager.query(
        `SELECT customer_id AS "customerId",
                created_at AS "createdAt",
                status,
                created_at >= CURRENT_TIMESTAMP - INTERVAL '15 seconds' AS "canCancel"
         FROM public.orders
         WHERE order_id = $1
         FOR UPDATE`,
        [orderId],
      )) as ExistingOrderRow[];
      if (!orderRows.length) {
        throw new NotFoundException('Narudžba nije pronađena.');
      }

      const order = orderRows[0];
      if (order.customerId !== user.id && !user.roles.includes('admin')) {
        throw new ForbiddenException('Možete otkazati samo vlastitu narudžbu.');
      }
      if (order.status === 'CANCELLED' || !order.canCancel) {
        throw new ConflictException(
          'Narudžbu možete otkazati samo dok je u pripremi.',
        );
      }

      const itemRows = (await manager.query(
        `SELECT order_item.product_id AS "productId",
                order_item.quantity AS "quantity"
         FROM public.seller_orders seller_order
         JOIN public.order_items order_item
           ON order_item.seller_order_id = seller_order.seller_order_id
         WHERE seller_order.order_id = $1`,
        [orderId],
      )) as CartLine[];

      for (const item of itemRows) {
        await manager.query(
          `UPDATE public.products
           SET stock_quantity = stock_quantity + $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE product_id = $2`,
          [item.quantity, item.productId],
        );
      }
      await manager.query(
        `UPDATE public.orders SET status = 'CANCELLED' WHERE order_id = $1`,
        [orderId],
      );
      await manager.query(
        `UPDATE public.seller_orders
         SET fulfillment_status = 'CANCELLED'
         WHERE order_id = $1`,
        [orderId],
      );

      const updatedOrder = await this.findOrder(manager, orderId);
      if (!updatedOrder) {
        throw new NotFoundException('Narudžba nije pronađena.');
      }
      return updatedOrder;
    });
  }

  private async getOrCreateLockedCart(
    manager: EntityManager,
    customerId: number,
  ): Promise<number> {
    await manager.query(
      `INSERT INTO public.carts (customer_id)
       VALUES ($1)
       ON CONFLICT (customer_id) DO NOTHING`,
      [customerId],
    );
    const cartId = await this.getLockedCart(manager, customerId);
    if (cartId === undefined) {
      throw new NotFoundException('Košaricu nije moguće učitati.');
    }
    return cartId;
  }

  private async getLockedCart(
    manager: EntityManager,
    customerId: number,
  ): Promise<number | undefined> {
    const rows = (await manager.query(
      `SELECT cart_id AS "cartId"
       FROM public.carts
       WHERE customer_id = $1
       FOR UPDATE`,
      [customerId],
    )) as CartRow[];
    return rows[0]?.cartId;
  }

  private async getCartForCartId(
    manager: EntityManager,
    cartId: number,
  ): Promise<CartLine[]> {
    const rows = (await manager.query(
      `SELECT product_id AS "productId", quantity
       FROM public.cart_items
       WHERE cart_id = $1
       ORDER BY added_at, cart_item_id`,
      [cartId],
    )) as CartLine[];
    return rows;
  }

  private async lockProducts(
    manager: EntityManager,
    productIds: number[],
  ): Promise<ProductRow[]> {
    if (!productIds.length) return [];
    return (await manager.query(
      `SELECT product.product_id AS id,
              product.name,
              product.seller_id AS "sellerId",
              seller.first_name AS "sellerFirstName",
              seller.last_name AS "sellerLastName",
              category.name AS category,
              product.price,
              product.stock_quantity AS "stockQuantity",
              product.status,
              product.sale_type AS "saleType"
       FROM public.products product
       JOIN public.users seller ON seller.user_id = product.seller_id
       JOIN public.categories category
         ON category.category_id = product.category_id
       WHERE product.product_id = ANY($1::integer[])
       ORDER BY product.product_id
       FOR UPDATE OF product`,
      [productIds],
    )) as ProductRow[];
  }

  private async replaceCartItems(
    manager: EntityManager,
    cartId: number,
    items: CartLine[],
  ): Promise<void> {
    await manager.query('DELETE FROM public.cart_items WHERE cart_id = $1', [
      cartId,
    ]);
    for (const item of items) {
      await manager.query(
        `INSERT INTO public.cart_items (cart_id, product_id, quantity)
         VALUES ($1, $2, $3)`,
        [cartId, item.productId, item.quantity],
      );
    }
    await manager.query(
      'UPDATE public.carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = $1',
      [cartId],
    );
  }

  private assertUniqueItems(items: CartLine[]): void {
    if (new Set(items.map((item) => item.productId)).size !== items.length) {
      throw new BadRequestException('Košarica sadrži ponovljene proizvode.');
    }
  }

  private insufficientStock(
    productName: string,
    availableQuantity: number,
  ): ConflictException {
    return new ConflictException(
      `Nema dovoljno zalihe za "${productName}". Dostupno: ${availableQuantity} kom.`,
    );
  }

  private async findOrder(
    manager: EntityManager,
    orderId: number,
  ): Promise<StoredOrder | undefined> {
    const rows = (await manager.query(
      `${this.orderQuery()}
       WHERE order_row.order_id = $1
       ORDER BY order_item.order_item_id`,
      [orderId],
    )) as OrderRow[];
    return this.mapOrders(rows)[0];
  }

  private orderQuery(): string {
    return `SELECT order_row.order_id AS "orderId",
                   order_row.customer_id AS "buyerId",
                   buyer.first_name AS "buyerFirstName",
                   buyer.last_name AS "buyerLastName",
                   order_row.created_at AS "createdAt",
                   order_row.total_amount AS total,
                   order_row.shipping_address AS "shippingAddress",
                   order_row.status,
                   order_item.product_id AS "productId",
                   product.name AS "productName",
                   category.name AS category,
                   order_item.unit_price AS price,
                   order_item.quantity,
                   product.seller_id AS "sellerId",
                   seller.first_name AS "sellerFirstName",
                   seller.last_name AS "sellerLastName"
            FROM public.orders order_row
            JOIN public.users buyer ON buyer.user_id = order_row.customer_id
            JOIN public.seller_orders seller_order
              ON seller_order.order_id = order_row.order_id
            JOIN public.order_items order_item
              ON order_item.seller_order_id = seller_order.seller_order_id
            JOIN public.products product
              ON product.product_id = order_item.product_id
            JOIN public.categories category
              ON category.category_id = product.category_id
            JOIN public.users seller ON seller.user_id = product.seller_id`;
  }

  private mapOrders(rows: OrderRow[]): StoredOrder[] {
    const orders = new Map<number, StoredOrder>();
    for (const row of rows) {
      let order = orders.get(row.orderId);
      if (!order) {
        order = {
          id: row.orderId,
          buyerId: row.buyerId,
          buyerName: `${row.buyerFirstName} ${row.buyerLastName}`.trim(),
          createdAt: new Date(row.createdAt).toISOString(),
          total: Number(row.total),
          shippingAddress: row.shippingAddress,
          status: row.status,
          items: [],
        };
        orders.set(row.orderId, order);
      }
      const item: StoredOrderItem = {
        productId: row.productId,
        name: row.productName,
        category: row.category,
        price: Number(row.price),
        quantity: row.quantity,
        sellerId: row.sellerId,
        seller: `${row.sellerFirstName} ${row.sellerLastName}`.trim(),
      };
      order.items.push(item);
    }
    return [...orders.values()];
  }
}
