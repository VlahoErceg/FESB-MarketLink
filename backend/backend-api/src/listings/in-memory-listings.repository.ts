import { Injectable } from '@nestjs/common';
import type { Listing } from './entities/listing.entity';
import type {
  ListingUpdate,
  ListingsRepository,
  NewListing,
} from './listings.repository';

@Injectable()
export class InMemoryListingsRepository implements ListingsRepository {
  private readonly listings = new Map<number, Listing>();
  private nextId = 1;

  async findAll(): Promise<Listing[]> {
    return [...this.listings.values()]
      .filter((listing) => listing.status === 'ACTIVE')
      .map((listing) => ({ ...listing }));
  }

  async findForManagement(sellerId?: number): Promise<Listing[]> {
    return [...this.listings.values()]
      .filter(
        (listing) => sellerId === undefined || listing.sellerId === sellerId,
      )
      .map((listing) => ({ ...listing }));
  }

  async findById(id: number): Promise<Listing | undefined> {
    const listing = this.listings.get(id);
    return listing ? { ...listing } : undefined;
  }

  async create(listing: NewListing): Promise<Listing> {
    const now = new Date().toISOString();
    const created: Listing = {
      ...listing,
      id: this.nextId,
      stockQuantity: listing.stockQuantity ?? 0,
      condition: listing.condition ?? 'Nije navedeno',
      status: listing.status ?? 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };
    this.listings.set(this.nextId, created);
    this.nextId += 1;
    return { ...created };
  }

  async update(
    id: number,
    listing: ListingUpdate,
  ): Promise<Listing | undefined> {
    const existing = this.listings.get(id);
    if (!existing) {
      return undefined;
    }

    const updated: Listing = {
      ...existing,
      ...listing,
      updatedAt: new Date().toISOString(),
    };
    this.listings.set(id, updated);
    return { ...updated };
  }

  async remove(id: number): Promise<boolean> {
    return this.listings.delete(id);
  }
}
