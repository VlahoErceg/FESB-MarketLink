import type { Listing } from './entities/listing.entity';

export const LISTINGS_REPOSITORY = Symbol('LISTINGS_REPOSITORY');

export type NewListing = Omit<
  Listing,
  'id' | 'createdAt' | 'updatedAt' | 'status'
> & { status?: Listing['status'] };
export type ListingUpdate = Partial<
  Pick<
    Listing,
    | 'title'
    | 'description'
    | 'price'
    | 'categoryId'
    | 'location'
    | 'imageUrl'
    | 'stockQuantity'
    | 'condition'
    | 'status'
  >
>;

export interface ListingsRepository {
  findAll(): Promise<Listing[]>;
  findForManagement(sellerId?: number): Promise<Listing[]>;
  findById(id: number): Promise<Listing | undefined>;
  create(listing: NewListing): Promise<Listing>;
  update(id: number, listing: ListingUpdate): Promise<Listing | undefined>;
  remove(id: number): Promise<boolean>;
}
