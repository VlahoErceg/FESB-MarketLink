import { apiRequest } from './auth-api';
import type { AuctionDurationDays, Auction } from './types';
import type { ApiOrder } from './commerce-api';

export interface ApiAuction {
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

export interface NewAuction {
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

export function mapApiAuction(auction: ApiAuction): Auction {
  return {
    ...auction,
    image: '✨',
    tone: 'peach',
  };
}

export function getAuctions(): Promise<ApiAuction[]> {
  return apiRequest('/auctions');
}

export function createAuction(input: NewAuction): Promise<ApiAuction> {
  return apiRequest(
    '/auctions',
    { method: 'POST', body: JSON.stringify(input) },
    true,
  );
}

export function placeAuctionBid(
  auctionId: number,
  amount: number,
): Promise<ApiAuction> {
  return apiRequest(
    `/auctions/${auctionId}/bids`,
    { method: 'POST', body: JSON.stringify({ amount }) },
    true,
  );
}

export function buyAuctionNow(
  auctionId: number,
  input: { shippingAddress: string; idempotencyKey: string },
): Promise<ApiOrder> {
  return apiRequest(
    `/auctions/${auctionId}/buy-now`,
    { method: 'POST', body: JSON.stringify(input) },
    true,
  );
}

export function checkoutAuctionWinner(
  auctionId: number,
  input: { shippingAddress: string; idempotencyKey: string },
): Promise<ApiOrder> {
  return apiRequest(
    `/auctions/${auctionId}/checkout`,
    { method: 'POST', body: JSON.stringify(input) },
    true,
  );
}

export type { AuctionDurationDays };
