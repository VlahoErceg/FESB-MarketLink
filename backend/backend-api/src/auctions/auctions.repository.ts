import type { PublicUser } from '../auth/auth.types';

export const AUCTIONS_REPOSITORY = Symbol('AUCTIONS_REPOSITORY');

export type AuctionDurationDays = 1 | 3 | 7;

export interface CreateAuctionInput {
  title: string;
  description: string;
  categoryId: number;
  location: string;
  condition: string;
  imageUrl?: string;
  durationDays: AuctionDurationDays;
  startingPrice?: number;
  buyNowPrice?: number;
}

export interface AuctionRecord {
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
  startingPrice: number | null;
  buyNowPrice: number | null;
  bid: number;
  bids: number;
  minimumIncrement: number;
  end_time: string;
  status: 'ACTIVE' | 'ENDED';
  highestBidderId: number | null;
  winnerPaymentExpiresAt: string | null;
}

export interface AuctionOrder {
  id: number;
  buyerId: number;
  buyerName: string;
  createdAt: string;
  total: number;
  shippingAddress: string;
  status: string;
  items: Array<{
    productId: number;
    name: string;
    category: string;
    price: number;
    quantity: number;
    sellerId: number;
    seller: string;
  }>;
}

export interface AuctionsRepository {
  findAll(): Promise<AuctionRecord[]>;
  findById(auctionId: number): Promise<AuctionRecord | undefined>;
  create(seller: PublicUser, input: CreateAuctionInput): Promise<AuctionRecord>;
  placeBid(
    auctionId: number,
    bidder: PublicUser,
    amount: number,
  ): Promise<AuctionRecord>;
  buyNow(
    auctionId: number,
    buyer: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder>;
  checkoutWinningBid(
    auctionId: number,
    buyer: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ): Promise<AuctionOrder>;
}

export function cents(amount: number): number {
  return Math.round(amount * 100);
}

export function minimumIncrementCents(currentBidCents: number): number {
  return Math.max(1, Math.ceil(currentBidCents * 0.05));
}
