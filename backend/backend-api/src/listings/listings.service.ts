import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import type { Listing } from './entities/listing.entity';
import {
  LISTINGS_REPOSITORY,
  type ListingUpdate,
  type ListingsRepository,
} from './listings.repository';

@Injectable()
export class ListingsService {
  constructor(
    @Inject(LISTINGS_REPOSITORY)
    private readonly listings: ListingsRepository,
  ) {}

  async create(
    createListingDto: CreateListingDto,
    user: PublicUser,
  ): Promise<Listing> {
    this.assertCanPublish(user);
    return this.listings.create({
      sellerId: user.id,
      title: createListingDto.title,
      description: createListingDto.description ?? '',
      price: createListingDto.price,
      categoryId: createListingDto.categoryId,
      location: createListingDto.location,
      stockQuantity: createListingDto.stockQuantity ?? 0,
      condition: createListingDto.condition ?? 'Nije navedeno',
      ...(createListingDto.imageUrl !== undefined && {
        imageUrl: createListingDto.imageUrl,
      }),
    });
  }

  findAll(): Promise<Listing[]> {
    return this.listings.findAll();
  }

  async findForManagement(user: PublicUser): Promise<Listing[]> {
    if (user.roles.includes('admin')) {
      return this.listings.findForManagement();
    }
    if (user.roles.includes('seller')) {
      return this.listings.findForManagement(user.id);
    }
    throw new ForbiddenException(
      'Za upravljanje oglasima potrebna je uloga Prodavač.',
    );
  }

  async findOne(id: number): Promise<Listing> {
    const listing = await this.listings.findById(id);
    if (!listing) {
      throw new NotFoundException('Oglas nije pronađen.');
    }
    return listing;
  }

  async update(
    id: number,
    updateListingDto: UpdateListingDto,
    user: PublicUser,
  ): Promise<Listing> {
    const existing = await this.findOne(id);
    this.assertCanManage(existing, user);
    const update: ListingUpdate = updateListingDto;
    const listing = await this.listings.update(id, update);
    if (!listing) {
      throw new NotFoundException('Oglas nije pronađen.');
    }
    return listing;
  }

  async remove(id: number, user: PublicUser): Promise<{ id: number }> {
    const existing = await this.findOne(id);
    this.assertCanManage(existing, user);
    const removed = await this.listings.remove(id);
    if (!removed) {
      throw new NotFoundException('Oglas nije pronađen.');
    }
    return { id };
  }

  private assertCanPublish(user: PublicUser): void {
    if (!user.roles.includes('seller') && !user.roles.includes('admin')) {
      throw new ForbiddenException('Za objavu oglasa potrebna je uloga Prodavač.');
    }
  }

  private assertCanManage(listing: Listing, user: PublicUser): void {
    if (user.roles.includes('admin')) {
      return;
    }
    if (
      !user.roles.includes('seller') ||
      listing.sellerId !== user.id
    ) {
      throw new ForbiddenException('Možete upravljati samo vlastitim oglasima.');
    }
  }
}
