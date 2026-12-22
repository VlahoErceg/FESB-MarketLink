import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import {
  AUCTIONS_REPOSITORY,
  type AuctionRecord,
  type AuctionsRepository,
  type CreateAuctionInput,
} from './auctions.repository';

@Injectable()
export class AuctionsService {
  constructor(
    @Inject(AUCTIONS_REPOSITORY)
    private readonly auctions: AuctionsRepository,
  ) {}

  findAll(): Promise<AuctionRecord[]> {
    return this.auctions.findAll();
  }

  async findById(auctionId: number): Promise<AuctionRecord> {
    this.assertValidId(auctionId);
    const auction = await this.auctions.findById(auctionId);
    if (!auction) throw new NotFoundException('Aukcija nije pronađena.');
    return auction;
  }

  create(user: PublicUser, input: CreateAuctionInput): Promise<AuctionRecord> {
    if (!user.roles.includes('seller')) {
      throw new ForbiddenException(
        'Aukciju može objaviti samo prodavač.',
      );
    }
    if (
      input.title.trim().length < 3 ||
      !input.location.trim() ||
      !input.condition.trim()
    ) {
      throw new BadRequestException(
        'Naziv, lokacija i stanje aukcije moraju biti ispunjeni.',
      );
    }
    if (
      input.startingPrice !== undefined &&
      input.buyNowPrice !== undefined &&
      input.buyNowPrice < input.startingPrice
    ) {
      throw new BadRequestException(
        'Cijena „Kupi odmah” ne može biti niža od početne cijene.',
      );
    }
    return this.auctions.create(user, input);
  }

  placeBid(
    auctionId: number,
    user: PublicUser,
    amount: number,
  ): Promise<AuctionRecord> {
    this.assertValidId(auctionId);
    if (!user.roles.includes('buyer')) {
      throw new ForbiddenException(
        'Licitirati može samo prijavljeni kupac.',
      );
    }
    return this.auctions.placeBid(auctionId, user, amount);
  }

  buyNow(
    auctionId: number,
    user: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ) {
    this.assertValidId(auctionId);
    this.assertBuyer(user);
    return this.auctions.buyNow(
      auctionId,
      user,
      this.normalizeAddress(shippingAddress),
      idempotencyKey,
    );
  }

  checkoutWinningBid(
    auctionId: number,
    user: PublicUser,
    shippingAddress: string,
    idempotencyKey: string,
  ) {
    this.assertValidId(auctionId);
    this.assertBuyer(user);
    return this.auctions.checkoutWinningBid(
      auctionId,
      user,
      this.normalizeAddress(shippingAddress),
      idempotencyKey,
    );
  }

  private assertBuyer(user: PublicUser): void {
    if (!user.roles.includes('buyer')) {
      throw new ForbiddenException(
        'Kupnju može dovršiti samo prijavljeni kupac.',
      );
    }
  }

  private assertValidId(auctionId: number): void {
    if (!Number.isSafeInteger(auctionId) || auctionId < 1) {
      throw new BadRequestException('Neispravan broj aukcije.');
    }
  }

  private normalizeAddress(address: string): string {
    const normalized = address.trim();
    if (normalized.length < 5) {
      throw new BadRequestException(
        'Adresa dostave mora sadržavati barem 5 znakova.',
      );
    }
    return normalized;
  }
}
