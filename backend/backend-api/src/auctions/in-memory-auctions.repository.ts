import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import {
  cents,
  minimumIncrementCents,
  type AuctionOrder,
  type AuctionRecord,
  type AuctionsRepository,
  type CreateAuctionInput,
} from './auctions.repository';

type Bid = {
  id: number;
  bidderId: number;
  bidderName: string;
  amount: number;
};

export class InMemoryAuctionsRepository implements AuctionsRepository {
  private readonly auctions = new Map<number, AuctionRecord>();
  private readonly bids = new Map<number, Bid[]>();
  private readonly orders = new Map<number, AuctionOrder>();
  private readonly paidAuctions = new Map<number, number>();
  private readonly payments = new Map<
    string,
    { auctionId: number; buyerId: number; orderId: number }
  >();
  private nextAuctionId = 1;
  private nextProductId = 1;
  private nextBidId = 1;
  private nextOrderId = 1;

  async findAll(): Promise<AuctionRecord[]> {
    this.finalizeExpiredAuctions();
    return [...this.auctions.values()].map((auction) => ({ ...auction }));
  }

  async findById(auctionId: number): Promise<AuctionRecord | undefined> {
    this.finalizeExpiredAuctions();
    const auction = this.auctions.get(auctionId);
    return auction ? { ...auction } : undefined;
  }

  async create(
    seller: PublicUser,
    input: CreateAuctionInput,
  ): Promise<AuctionRecord> {
    const now = Date.now();
    const auction: AuctionRecord = {
      id: this.nextAuctionId++,
      productId: this.nextProductId++,
      sellerId: seller.id,
      seller: `${seller.firstName} ${seller.lastName}`.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      categoryId: input.categoryId,
      category: '',
      city: input.location.trim(),
      condition: input.condition.trim(),
      imageUrl: input.imageUrl ?? '',
      startingPrice: input.startingPrice ?? null,
      buyNowPrice: input.buyNowPrice ?? null,
      bid: input.startingPrice ?? 0,
      bids: 0,
      minimumIncrement: 0.01,
      end_time: new Date(
        now + input.durationDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
      status: 'ACTIVE',
      highestBidderId: null,
      winnerPaymentExpiresAt: new Date(
        now +
          (input.durationDays * 24 + 24) * 60 * 60 * 1000,
      ).toISOString(),
    };
    this.auctions.set(auction.id, auction);
    this.bids.set(auction.id, []);
    return { ...auction };
  }

  async placeBid(
    auctionId: number,
    bidder: PublicUser,
    amount: number,
  ): Promise<AuctionRecord> {
    const auction = this.getActiveAuction(auctionId);
    if (auction.sellerId === bidder.id) {
      throw new ForbiddenException('Ne možeš licitirati na vlastitoj aukciji.');
    }

    const bids = this.bids.get(auctionId) ?? [];
    const previousBid = bids[bids.length - 1];
    const amountCents = cents(amount);
    const minimumBidCents = previousBid
      ? cents(auction.bid) + cents(auction.minimumIncrement)
      : auction.startingPrice === null
        ? 1
        : cents(auction.startingPrice);

    if (amountCents < minimumBidCents) {
      throw new BadRequestException(
        `Minimalna ponuda je €${(minimumBidCents / 100).toFixed(2)}.`,
      );
    }
    if (
      !previousBid &&
      auction.buyNowPrice !== null &&
      amountCents >= cents(auction.buyNowPrice)
    ) {
      throw new ConflictException(
        'Iznos doseže cijenu „Kupi odmah”. Upotrijebi tu opciju.',
      );
    }

    bids.push({
      id: this.nextBidId++,
      bidderId: bidder.id,
      bidderName: `${bidder.firstName} ${bidder.lastName}`.trim(),
      amount: amountCents / 100,
    });
    auction.bid = amountCents / 100;
    auction.bids = bids.length;
    auction.highestBidderId = bidder.id;
    auction.minimumIncrement =
      minimumIncrementCents(amountCents) / 100;
    return { ...auction };
  }

  async buyNow(
    auctionId: number,
    buyer: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder> {
    const existing = this.findIdempotentOrder(
      auctionId,
      buyer.id,
      idempotencyKey,
    );
    if (existing) return existing;

    const auction = this.getActiveAuction(auctionId);
    if (auction.sellerId === buyer.id) {
      throw new ForbiddenException('Ne možeš kupiti vlastitu aukciju.');
    }
    if (auction.buyNowPrice === null) {
      throw new ConflictException(
        'Kupnja odmah nije dostupna za ovu aukciju.',
      );
    }
    if ((this.bids.get(auctionId) ?? []).length) {
      throw new ConflictException(
        '„Kupi odmah” nije dostupno nakon prve ponude.',
      );
    }

    const bid: Bid = {
      id: this.nextBidId++,
      bidderId: buyer.id,
      bidderName: `${buyer.firstName} ${buyer.lastName}`.trim(),
      amount: auction.buyNowPrice,
    };
    this.bids.set(auctionId, [bid]);
    auction.bid = bid.amount;
    auction.bids = 1;
    auction.highestBidderId = buyer.id;
    auction.status = 'ENDED';
    const order = this.createOrder(
      auction,
      buyer,
      shippingAddress,
      bid.amount,
      idempotencyKey,
    );
    this.paidAuctions.set(auctionId, order.id);
    return order;
  }

  async checkoutWinningBid(
    auctionId: number,
    buyer: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder> {
    const existing = this.findIdempotentOrder(
      auctionId,
      buyer.id,
      idempotencyKey,
    );
    if (existing) return existing;

    this.finalizeExpiredAuctions();
    const auction = this.auctions.get(auctionId);
    if (!auction) throw new NotFoundException('Aukcija nije pronađena.');
    if (auction.sellerId === buyer.id) {
      throw new ForbiddenException('Ne možeš kupiti vlastitu aukciju.');
    }
    if (
      auction.status !== 'ENDED' ||
      !auction.winnerPaymentExpiresAt ||
      Date.now() > Date.parse(auction.winnerPaymentExpiresAt)
    ) {
      throw new ConflictException(
        'Rok za dovršetak kupnje je istekao ili aukcija još traje.',
      );
    }
    if (auction.highestBidderId !== buyer.id) {
      throw new ForbiddenException(
        'Kupnju može dovršiti samo najviši ponuđač.',
      );
    }
    if (this.paidAuctions.has(auctionId)) {
      throw new ConflictException('Aukcija je već prodana.');
    }

    const order = this.createOrder(
      auction,
      buyer,
      shippingAddress,
      auction.bid,
      idempotencyKey,
    );
    this.paidAuctions.set(auctionId, order.id);
    return order;
  }

  private getActiveAuction(auctionId: number): AuctionRecord {
    this.finalizeExpiredAuctions();
    const auction = this.auctions.get(auctionId);
    if (!auction) throw new NotFoundException('Aukcija nije pronađena.');
    if (
      auction.status !== 'ACTIVE' ||
      Date.parse(auction.end_time) <= Date.now()
    ) {
      throw new ConflictException('Aukcija više nije aktivna.');
    }
    return auction;
  }

  private finalizeExpiredAuctions(): void {
    const now = Date.now();
    for (const auction of this.auctions.values()) {
      if (
        auction.status === 'ACTIVE' &&
        Date.parse(auction.end_time) <= now
      ) {
        auction.status = 'ENDED';
      }
    }
  }

  private findIdempotentOrder(
    auctionId: number,
    buyerId: number,
    idempotencyKey: string,
  ): AuctionOrder | undefined {
    const payment = this.payments.get(idempotencyKey);
    if (!payment) return undefined;
    if (payment.auctionId !== auctionId || payment.buyerId !== buyerId) {
      throw new ConflictException(
        'Ključ plaćanja već je iskorišten za drugu kupnju.',
      );
    }
    const order = this.orders.get(payment.orderId);
    if (!order) throw new NotFoundException('Narudžba nije pronađena.');
    return order;
  }

  private createOrder(
    auction: AuctionRecord,
    buyer: PublicUser,
    shippingAddress: string,
    amount: number,
    idempotencyKey: string,
  ): AuctionOrder {
    const order: AuctionOrder = {
      id: this.nextOrderId++,
      buyerId: buyer.id,
      buyerName: `${buyer.firstName} ${buyer.lastName}`.trim(),
      createdAt: new Date().toISOString(),
      total: amount,
      shippingAddress,
      status: 'CONFIRMED',
      items: [
        {
          productId: auction.productId,
          name: auction.title,
          category: auction.category,
          price: amount,
          quantity: 1,
          sellerId: auction.sellerId,
          seller: auction.seller,
        },
      ],
    };
    this.orders.set(order.id, order);
    this.payments.set(idempotencyKey, {
      auctionId: auction.id,
      buyerId: buyer.id,
      orderId: order.id,
    });
    return order;
  }
}
