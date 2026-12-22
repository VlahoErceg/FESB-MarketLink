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
import {
  cents,
  minimumIncrementCents,
  type AuctionOrder,
  type AuctionRecord,
  type AuctionsRepository,
  type CreateAuctionInput,
} from './auctions.repository';

type AuctionRow = {
  id: number;
  productId: number;
  sellerId: number;
  seller: string;
  title: string;
  description: string;
  categoryId: number;
  category: string;
  city: string;
  condition: string;
  imageUrl: string;
  startingPrice: string | null;
  buyNowPrice: string | null;
  currentPrice?: string;
  bid: string;
  bids: string;
  minimumIncrement: string;
  endTime: Date | string;
  status: 'ACTIVE' | 'ENDED';
  highestBidderId: number | null;
  winnerPaymentExpiresAt: Date | string | null;
  canBid?: boolean;
  canPay?: boolean;
  stockQuantity?: number;
  productStatus?: string;
  saleType?: string;
};

type TopBidRow = {
  bidId: number;
  bidderId: number;
  bidderName: string;
  amount: string;
};

type ExpiredAuctionRow = {
  id: number;
  productName: string;
};

type IdempotentPaymentRow = {
  customerId: number;
  orderId: number;
  auctionId: number | null;
};

type PaidAuctionRow = {
  buyerId: number;
  orderId: number;
};

type AuctionOrderRow = {
  id: number;
  buyerId: number;
  buyerFirstName: string;
  buyerLastName: string;
  createdAt: Date | string;
  total: string;
  shippingAddress: string;
  status: string;
  productId: number;
  name: string;
  category: string;
  price: string;
  quantity: number;
  sellerId: number;
  sellerFirstName: string;
  sellerLastName: string;
};

@Injectable()
export class TypeOrmAuctionsRepository implements AuctionsRepository {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findAll(): Promise<AuctionRecord[]> {
    return this.dataSource.transaction(async (manager) => {
      await this.finalizeExpiredAuctions(manager);
      const rows = (await manager.query(
        `${this.auctionQuery()}
         WHERE auction.status IN ('ACTIVE', 'ENDED')
           AND product.status = 'ACTIVE'
         ORDER BY auction.start_time DESC, auction.auction_id DESC`,
      )) as AuctionRow[];
      return rows.map((row) => this.mapAuction(row));
    });
  }

  findById(auctionId: number): Promise<AuctionRecord | undefined> {
    return this.dataSource.transaction(async (manager) => {
      await this.finalizeExpiredAuctions(manager);
      const rows = (await manager.query(
        `${this.auctionQuery()}
         WHERE auction.auction_id = $1
           AND auction.status IN ('ACTIVE', 'ENDED')
           AND product.status = 'ACTIVE'`,
        [auctionId],
      )) as AuctionRow[];
      return rows[0] ? this.mapAuction(rows[0]) : undefined;
    });
  }

  create(
    seller: PublicUser,
    input: CreateAuctionInput,
  ): Promise<AuctionRecord> {
    return this.dataSource.transaction(async (manager) => {
      const categories = (await manager.query(
        'SELECT category_id FROM public.categories WHERE category_id = $1',
        [input.categoryId],
      )) as Array<{ category_id: number }>;
      if (!categories.length) {
        throw new BadRequestException('Odabrana kategorija ne postoji.');
      }

      const products = (await manager.query(
        `INSERT INTO public.products
           (seller_id, category_id, name, description, sale_type, price,
            stock_quantity, status, image_url, location, "condition")
         VALUES ($1, $2, $3, $4, 'AUCTION', $5, 1, 'ACTIVE', $6, $7, $8)
         RETURNING product_id AS id`,
        [
          seller.id,
          input.categoryId,
          input.title.trim(),
          input.description.trim(),
          input.startingPrice ?? null,
          input.imageUrl ?? '',
          input.location.trim(),
          input.condition.trim(),
        ],
      )) as Array<{ id: number }>;
      const productId = products[0].id;
      const openingPrice = input.startingPrice ?? null;

      const auctions = (await manager.query(
        `INSERT INTO public.auctions
           (product_id, starting_price, current_price, minimum_increment,
            start_time, end_time, status, buy_now_price)
         VALUES (
           $1, $2, $3, 0.01, CURRENT_TIMESTAMP,
           CURRENT_TIMESTAMP + ($4::integer * INTERVAL '1 day'),
           'ACTIVE', $5
         )
         RETURNING auction_id AS id`,
        [
          productId,
          openingPrice,
          openingPrice ?? 0,
          input.durationDays,
          input.buyNowPrice ?? null,
        ],
      )) as Array<{ id: number }>;

      const auction = await this.findAuction(manager, auctions[0].id);
      if (!auction) {
        throw new NotFoundException('Stvorena aukcija nije pronađena.');
      }
      return this.mapAuction(auction);
    });
  }

  placeBid(
    auctionId: number,
    bidder: PublicUser,
    amount: number,
  ): Promise<AuctionRecord> {
    return this.dataSource.transaction(async (manager) => {
      await this.finalizeExpiredAuctions(manager);
      const auctionRows = (await manager.query(
        `SELECT auction.auction_id AS id,
                auction.product_id AS "productId",
                auction.status,
                auction.end_time AS "endTime",
                auction.starting_price AS "startingPrice",
                auction.current_price AS "currentPrice",
                auction.minimum_increment AS "minimumIncrement",
                auction.buy_now_price AS "buyNowPrice",
                product.seller_id AS "sellerId",
                product.name AS title,
                product.status AS "productStatus",
                product.sale_type AS "saleType",
                auction.end_time > CURRENT_TIMESTAMP AS "canBid"
         FROM public.auctions auction
         JOIN public.products product
           ON product.product_id = auction.product_id
         WHERE auction.auction_id = $1
         FOR UPDATE OF auction, product`,
        [auctionId],
      )) as AuctionRow[];
      const auction = auctionRows[0];
      if (!auction) throw new NotFoundException('Aukcija nije pronađena.');
      if (auction.sellerId === bidder.id) {
        throw new ForbiddenException(
          'Ne možeš licitirati na vlastitoj aukciji.',
        );
      }
      if (
        auction.status !== 'ACTIVE' ||
        !auction.canBid ||
        auction.productStatus !== 'ACTIVE' ||
        auction.saleType !== 'AUCTION'
      ) {
        throw new ConflictException('Aukcija više nije aktivna.');
      }

      const previousBid = await this.findTopBid(manager, auctionId);
      const amountCents = cents(amount);
      const minimumBidCents = previousBid
        ? cents(Number(auction.currentPrice ?? auction.bid)) +
          minimumIncrementCents(
            cents(Number(auction.currentPrice ?? auction.bid)),
          )
        : auction.startingPrice === null
          ? 1
          : cents(Number(auction.startingPrice));

      if (amountCents < minimumBidCents) {
        throw new BadRequestException(
          `Minimalna ponuda je €${(minimumBidCents / 100).toFixed(2)}.`,
        );
      }
      if (
        !previousBid &&
        auction.buyNowPrice !== null &&
        amountCents >= cents(Number(auction.buyNowPrice))
      ) {
        throw new ConflictException(
          'Iznos doseže cijenu „Kupi odmah”. Upotrijebi tu opciju.',
        );
      }

      await manager.query(
        `INSERT INTO public.bids (auction_id, bidder_id, amount)
         VALUES ($1, $2, $3)`,
        [auctionId, bidder.id, (amountCents / 100).toFixed(2)],
      );
      const nextIncrementCents = minimumIncrementCents(amountCents);
      await manager.query(
        `UPDATE public.auctions
         SET current_price = $1, minimum_increment = $2
         WHERE auction_id = $3`,
        [
          (amountCents / 100).toFixed(2),
          (nextIncrementCents / 100).toFixed(2),
          auctionId,
        ],
      );

      if (previousBid && previousBid.bidderId !== bidder.id) {
        await manager.query(
          `INSERT INTO public.notifications (user_id, title, message)
           VALUES ($1, 'Aukcijska ponuda nadmašena', $2)`,
          [
            previousBid.bidderId,
            `Netko je nadmašio tvoju ponudu za aukciju „${auction.title}”. Trenutačna ponuda je €${(amountCents / 100).toFixed(2)}.`,
          ],
        );
      }

      const updated = await this.findAuction(manager, auctionId);
      if (!updated) throw new NotFoundException('Aukcija nije pronađena.');
      return this.mapAuction(updated);
    });
  }

  buyNow(
    auctionId: number,
    buyer: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockIdempotencyKey(manager, idempotencyKey);
      const existing = await this.findIdempotentOrder(
        manager,
        auctionId,
        buyer.id,
        idempotencyKey,
      );
      if (existing) return existing;
      await this.finalizeExpiredAuctions(manager);

      const auctionRows = (await manager.query(
        `SELECT auction.auction_id AS id,
                auction.product_id AS "productId",
                auction.status,
                auction.end_time AS "endTime",
                auction.buy_now_price AS "buyNowPrice",
                product.seller_id AS "sellerId",
                product.stock_quantity AS "stockQuantity",
                product.name AS title,
                product.status AS "productStatus",
                product.sale_type AS "saleType",
                auction.end_time > CURRENT_TIMESTAMP AS "canBid"
         FROM public.auctions auction
         JOIN public.products product
           ON product.product_id = auction.product_id
         WHERE auction.auction_id = $1
         FOR UPDATE OF auction, product`,
        [auctionId],
      )) as AuctionRow[];
      const auction = auctionRows[0];
      if (!auction) throw new NotFoundException('Aukcija nije pronađena.');
      if (auction.sellerId === buyer.id) {
        throw new ForbiddenException(
          'Ne možeš kupiti vlastitu aukciju.',
        );
      }
      if (
        auction.status !== 'ACTIVE' ||
        !auction.canBid ||
        auction.buyNowPrice === null ||
        auction.productStatus !== 'ACTIVE' ||
        auction.saleType !== 'AUCTION'
      ) {
        throw new ConflictException(
          'Kupnja odmah više nije dostupna za ovu aukciju.',
        );
      }
      if (!auction.stockQuantity || auction.stockQuantity < 1) {
        throw new ConflictException('Artikl više nije dostupan.');
      }

      const existingWinner = await this.findPaidAuctionOrder(
        manager,
        auctionId,
      );
      if (existingWinner) {
        if (existingWinner.buyerId !== buyer.id) {
          throw new ConflictException('Aukcija je već prodana.');
        }
        const order = await this.findOrder(manager, existingWinner.orderId);
        if (!order) throw new NotFoundException('Narudžba nije pronađena.');
        return order;
      }
      const priorBid = await this.findTopBid(manager, auctionId);
      if (priorBid) {
        throw new ConflictException(
          '„Kupi odmah” nije dostupno nakon prve ponude.',
        );
      }

      const amountCents = cents(Number(auction.buyNowPrice));
      const bidRows = (await manager.query(
        `INSERT INTO public.bids (auction_id, bidder_id, amount)
         VALUES ($1, $2, $3)
         RETURNING bid_id AS id`,
        [auctionId, buyer.id, (amountCents / 100).toFixed(2)],
      )) as Array<{ id: number }>;
      await manager.query(
        `UPDATE public.auctions
         SET current_price = $1,
             minimum_increment = $2,
             status = 'ENDED'
         WHERE auction_id = $3`,
        [
          (amountCents / 100).toFixed(2),
          (minimumIncrementCents(amountCents) / 100).toFixed(2),
          auctionId,
        ],
      );

      return this.createPaidOrder(
        manager,
        auction,
        buyer,
        bidRows[0].id,
        amountCents,
        shippingAddress,
        idempotencyKey,
      );
    });
  }

  checkoutWinningBid(
    auctionId: number,
    buyer: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockIdempotencyKey(manager, idempotencyKey);
      const existing = await this.findIdempotentOrder(
        manager,
        auctionId,
        buyer.id,
        idempotencyKey,
      );
      if (existing) return existing;
      await this.finalizeExpiredAuctions(manager);

      const auctionRows = (await manager.query(
        `SELECT auction.auction_id AS id,
                auction.product_id AS "productId",
                auction.status,
                auction.end_time AS "endTime",
                auction.end_time + INTERVAL '24 hours' >= CURRENT_TIMESTAMP
                  AS "canPay",
                product.seller_id AS "sellerId",
                product.stock_quantity AS "stockQuantity",
                product.name AS title,
                product.status AS "productStatus",
                product.sale_type AS "saleType"
         FROM public.auctions auction
         JOIN public.products product
           ON product.product_id = auction.product_id
         WHERE auction.auction_id = $1
         FOR UPDATE OF auction, product`,
        [auctionId],
      )) as AuctionRow[];
      const auction = auctionRows[0];
      if (!auction) throw new NotFoundException('Aukcija nije pronađena.');
      if (auction.sellerId === buyer.id) {
        throw new ForbiddenException(
          'Ne možeš kupiti vlastitu aukciju.',
        );
      }
      if (auction.status !== 'ENDED' || !auction.canPay) {
        throw new ConflictException(
          'Rok za dovršetak kupnje je istekao ili aukcija još traje.',
        );
      }

      const existingWinner = await this.findPaidAuctionOrder(
        manager,
        auctionId,
      );
      if (existingWinner) {
        if (existingWinner.buyerId !== buyer.id) {
          throw new ConflictException('Aukcija je već prodana.');
        }
        const order = await this.findOrder(manager, existingWinner.orderId);
        if (!order) throw new NotFoundException('Narudžba nije pronađena.');
        return order;
      }

      const winningBid = await this.findTopBid(manager, auctionId);
      if (!winningBid || winningBid.bidderId !== buyer.id) {
        throw new ForbiddenException(
          'Kupnju može dovršiti samo najviši ponuđač.',
        );
      }
      if (!auction.stockQuantity || auction.stockQuantity < 1) {
        throw new ConflictException('Artikl više nije dostupan.');
      }
      if (
        auction.productStatus !== 'ACTIVE' ||
        auction.saleType !== 'AUCTION'
      ) {
        throw new ConflictException('Aukcijski artikl više nije dostupan.');
      }

      return this.createPaidOrder(
        manager,
        auction,
        buyer,
        winningBid.bidId,
        cents(Number(winningBid.amount)),
        shippingAddress,
        idempotencyKey,
      );
    });
  }

  private async createPaidOrder(
    manager: EntityManager,
    auction: AuctionRow,
    buyer: PublicUser,
    winningBidId: number,
    amountCents: number,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder> {
    const orders = (await manager.query(
      `INSERT INTO public.orders
         (customer_id, status, total_amount, shipping_address)
       VALUES ($1, 'CONFIRMED', $2, $3)
       RETURNING order_id AS id`,
      [buyer.id, (amountCents / 100).toFixed(2), shippingAddress],
    )) as Array<{ id: number }>;
    const orderId = orders[0].id;

    const sellerOrders = (await manager.query(
      `INSERT INTO public.seller_orders (order_id, seller_id)
       VALUES ($1, $2)
       RETURNING seller_order_id AS id`,
      [orderId, auction.sellerId],
    )) as Array<{ id: number }>;
    await manager.query(
      `INSERT INTO public.order_items
         (product_id, quantity, unit_price, subtotal, seller_order_id)
       VALUES ($1, 1, $2, $2, $3)`,
      [
        auction.productId,
        (amountCents / 100).toFixed(2),
        sellerOrders[0].id,
      ],
    );

    const updatedProducts = (await manager.query(
      `UPDATE public.products
       SET stock_quantity = stock_quantity - 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $1 AND stock_quantity >= 1
       RETURNING product_id`,
      [auction.productId],
    )) as Array<{ product_id: number }>;
    if (!updatedProducts.length) {
      throw new ConflictException('Artikl više nije dostupan.');
    }

    await manager.query(
      `INSERT INTO public.payments
         (order_id, amount, payment_method, status, idempotency_key)
       VALUES ($1, $2, 'simulated', 'SUCCEEDED', $3)`,
      [orderId, (amountCents / 100).toFixed(2), idempotencyKey],
    );
    await manager.query(
      `INSERT INTO public.auction_winners
         (auction_id, buyer_id, winning_bid_id, final_price, order_id,
          status, offer_expires_at)
       VALUES (
         $1, $2, $3, $4, $5, 'PAID',
         (SELECT end_time + INTERVAL '24 hours'
          FROM public.auctions WHERE auction_id = $1)
       )`,
      [
        auction.id,
        buyer.id,
        winningBidId,
        (amountCents / 100).toFixed(2),
        orderId,
      ],
    );
    await manager.query(
      `INSERT INTO public.notifications (user_id, title, message)
       VALUES ($1, 'Kupnja na aukciji potvrđena', $2)`,
      [
        buyer.id,
        `Kupnja artikla „${auction.title}” putem aukcije je potvrđena.`,
      ],
    );

    const order = await this.findOrder(manager, orderId);
    if (!order) throw new NotFoundException('Stvorena narudžba nije pronađena.');
    return order;
  }

  private async lockIdempotencyKey(
    manager: EntityManager,
    idempotencyKey: string,
  ): Promise<void> {
    await manager.query(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [idempotencyKey],
    );
  }

  private async findIdempotentOrder(
    manager: EntityManager,
    auctionId: number,
    buyerId: number,
    idempotencyKey: string,
  ): Promise<AuctionOrder | undefined> {
    const rows = (await manager.query(
      `SELECT payment.order_id AS "orderId",
              order_row.customer_id AS "customerId",
              winner.auction_id AS "auctionId"
       FROM public.payments payment
       JOIN public.orders order_row
         ON order_row.order_id = payment.order_id
       LEFT JOIN public.auction_winners winner
         ON winner.order_id = order_row.order_id
       WHERE payment.idempotency_key = $1
       FOR UPDATE OF payment`,
      [idempotencyKey],
    )) as IdempotentPaymentRow[];
    if (!rows.length) return undefined;
    const existing = rows[0];
    if (
      existing.customerId !== buyerId ||
      existing.auctionId !== auctionId
    ) {
      throw new ConflictException(
        'Ključ plaćanja već je iskorišten za drugu kupnju.',
      );
    }
    const order = await this.findOrder(manager, existing.orderId);
    if (!order) throw new NotFoundException('Narudžba nije pronađena.');
    return order;
  }

  private async findPaidAuctionOrder(
    manager: EntityManager,
    auctionId: number,
  ): Promise<PaidAuctionRow | undefined> {
    const rows = (await manager.query(
      `SELECT buyer_id AS "buyerId", order_id AS "orderId"
       FROM public.auction_winners
       WHERE auction_id = $1 AND status = 'PAID'
       FOR UPDATE`,
      [auctionId],
    )) as PaidAuctionRow[];
    return rows[0];
  }

  private async findOrder(
    manager: EntityManager,
    orderId: number,
  ): Promise<AuctionOrder | undefined> {
    const rows = (await manager.query(
      `SELECT order_row.order_id AS id,
              order_row.customer_id AS "buyerId",
              buyer.first_name AS "buyerFirstName",
              buyer.last_name AS "buyerLastName",
              order_row.created_at AS "createdAt",
              order_row.total_amount AS total,
              order_row.shipping_address AS "shippingAddress",
              order_row.status,
              order_item.product_id AS "productId",
              product.name,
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
       JOIN public.users seller ON seller.user_id = product.seller_id
       WHERE order_row.order_id = $1
       ORDER BY order_item.order_item_id`,
      [orderId],
    )) as AuctionOrderRow[];
    if (!rows.length) return undefined;
    const first = rows[0];
    return {
      id: first.id,
      buyerId: first.buyerId,
      buyerName: `${first.buyerFirstName} ${first.buyerLastName}`.trim(),
      createdAt: new Date(first.createdAt).toISOString(),
      total: Number(first.total),
      shippingAddress: first.shippingAddress,
      status: first.status,
      items: rows.map((row) => ({
        productId: row.productId,
        name: row.name,
        category: row.category,
        price: Number(row.price),
        quantity: row.quantity,
        sellerId: row.sellerId,
        seller: `${row.sellerFirstName} ${row.sellerLastName}`.trim(),
      })),
    };
  }

  private async finalizeExpiredAuctions(
    manager: EntityManager,
  ): Promise<void> {
    const expired = (await manager.query(
      `SELECT auction.auction_id AS id, product.name AS "productName"
       FROM public.auctions auction
       JOIN public.products product
         ON product.product_id = auction.product_id
       WHERE auction.status = 'ACTIVE'
         AND auction.end_time <= CURRENT_TIMESTAMP
       ORDER BY auction.auction_id
       FOR UPDATE OF auction`,
    )) as ExpiredAuctionRow[];

    for (const auction of expired) {
      const winner = await this.findTopBid(manager, auction.id);
      await manager.query(
        `UPDATE public.auctions
         SET status = 'ENDED'
         WHERE auction_id = $1 AND status = 'ACTIVE'`,
        [auction.id],
      );
      if (winner) {
        await manager.query(
          `INSERT INTO public.notifications (user_id, title, message)
           VALUES ($1, 'Aukcija završena — najviši ponuđač', $2)`,
          [
            winner.bidderId,
            `Pobijedio/la si na aukciji „${auction.productName}”. Dovrši kupnju u roku od 24 sata.`,
          ],
        );
      }
    }
  }

  private async findTopBid(
    manager: EntityManager,
    auctionId: number,
  ): Promise<TopBidRow | undefined> {
    const rows = (await manager.query(
      `SELECT bid.bid_id AS "bidId",
              bid.bidder_id AS "bidderId",
              CONCAT(bidder.first_name, ' ', bidder.last_name) AS "bidderName",
              bid.amount
       FROM public.bids bid
       JOIN public.users bidder ON bidder.user_id = bid.bidder_id
       WHERE bid.auction_id = $1
       ORDER BY bid.amount DESC, bid.created_at DESC, bid.bid_id DESC
       LIMIT 1`,
      [auctionId],
    )) as TopBidRow[];
    return rows[0];
  }

  private async findAuction(
    manager: EntityManager,
    auctionId: number,
  ): Promise<AuctionRow | undefined> {
    const rows = (await manager.query(
      `${this.auctionQuery()}
       WHERE auction.auction_id = $1
         AND auction.status IN ('ACTIVE', 'ENDED')
         AND product.status = 'ACTIVE'`,
      [auctionId],
    )) as AuctionRow[];
    return rows[0];
  }

  private auctionQuery(): string {
    return `SELECT auction.auction_id AS id,
                   product.product_id AS "productId",
                   product.seller_id AS "sellerId",
                   CONCAT(seller.first_name, ' ', seller.last_name) AS seller,
                   product.name AS title,
                   product.description,
                   product.category_id AS "categoryId",
                   category.name AS category,
                   product.location AS city,
                   product."condition",
                   product.image_url AS "imageUrl",
                   auction.starting_price AS "startingPrice",
                   auction.buy_now_price AS "buyNowPrice",
                   auction.current_price AS bid,
                   bid_count.total AS bids,
                   auction.minimum_increment AS "minimumIncrement",
                   auction.end_time AS "endTime",
                   auction.status,
                   top_bid."bidderId" AS "highestBidderId",
                   CASE
                     WHEN top_bid."bidderId" IS NOT NULL
                       AND NOT EXISTS (
                         SELECT 1
                         FROM public.auction_winners winner
                         WHERE winner.auction_id = auction.auction_id
                           AND winner.status = 'PAID'
                       )
                     THEN auction.end_time + INTERVAL '24 hours'
                     ELSE NULL
                   END AS "winnerPaymentExpiresAt"
            FROM public.auctions auction
            JOIN public.products product
              ON product.product_id = auction.product_id
            JOIN public.users seller ON seller.user_id = product.seller_id
            JOIN public.categories category
              ON category.category_id = product.category_id
            LEFT JOIN LATERAL (
              SELECT COUNT(*) AS total
              FROM public.bids bid
              WHERE bid.auction_id = auction.auction_id
            ) bid_count ON TRUE
            LEFT JOIN LATERAL (
              SELECT bid.bidder_id AS "bidderId"
              FROM public.bids bid
              WHERE bid.auction_id = auction.auction_id
              ORDER BY bid.amount DESC, bid.created_at DESC, bid.bid_id DESC
              LIMIT 1
            ) top_bid ON TRUE`;
  }

  private mapAuction(row: AuctionRow): AuctionRecord {
    return {
      id: row.id,
      productId: row.productId,
      sellerId: row.sellerId,
      seller: row.seller,
      title: row.title,
      description: row.description,
      categoryId: row.categoryId,
      category: row.category,
      city: row.city,
      condition: row.condition,
      imageUrl: row.imageUrl,
      startingPrice:
        row.startingPrice === null ? null : Number(row.startingPrice),
      buyNowPrice: row.buyNowPrice === null ? null : Number(row.buyNowPrice),
      bid: Number(row.bid),
      bids: Number(row.bids),
      minimumIncrement:
        minimumIncrementCents(cents(Number(row.bid))) / 100,
      end_time: new Date(row.endTime).toISOString(),
      status: row.status,
      highestBidderId: row.highestBidderId,
      winnerPaymentExpiresAt: row.winnerPaymentExpiresAt
        ? new Date(row.winnerPaymentExpiresAt).toISOString()
        : null,
    };
  }
}
