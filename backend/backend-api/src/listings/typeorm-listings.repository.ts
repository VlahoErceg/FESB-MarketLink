import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductEntity } from './entities/product.entity';
import type { Listing } from './entities/listing.entity';
import type {
  ListingUpdate,
  ListingsRepository,
  NewListing,
} from './listings.repository';

function getListingStatus(status: string): Listing['status'] {
  if (status === 'ACTIVE' || status === 'INACTIVE' || status === 'REMOVED') {
    return status;
  }
  throw new InternalServerErrorException(
    `Status proizvoda ${status} nije podržan.`,
  );
}

@Injectable()
export class TypeOrmListingsRepository implements ListingsRepository {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
  ) {}

  async findAll(): Promise<Listing[]> {
    const products = await this.products.find({
      where: { saleType: 'FIXED_PRICE', status: 'ACTIVE' },
      relations: { seller: true, category: true },
      order: { createdAt: 'DESC' },
    });
    return products.map((product) => this.toListing(product));
  }

  async findForManagement(sellerId?: number): Promise<Listing[]> {
    const products = await this.products.find({
      where: {
        saleType: 'FIXED_PRICE',
        ...(sellerId !== undefined && { sellerId }),
      },
      relations: { seller: true, category: true },
      order: { createdAt: 'DESC' },
    });
    return products.map((product) => this.toListing(product));
  }

  async findById(id: number): Promise<Listing | undefined> {
    const product = await this.products.findOne({
      where: { id, saleType: 'FIXED_PRICE' },
      relations: { seller: true, category: true },
    });
    return product ? this.toListing(product) : undefined;
  }

  async create(listing: NewListing): Promise<Listing> {
    const product = this.products.create({
      sellerId: listing.sellerId,
      categoryId: listing.categoryId,
      name: listing.title,
      description: listing.description,
      saleType: 'FIXED_PRICE',
      price: String(listing.price),
      stockQuantity: listing.stockQuantity,
      status: 'ACTIVE',
      imageUrl: listing.imageUrl ?? '',
      location: listing.location,
      condition: listing.condition,
    });
    const saved = await this.products.save(product);
    const withRelations = await this.products.findOneOrFail({
      where: { id: saved.id },
      relations: { seller: true, category: true },
    });
    return this.toListing(withRelations);
  }

  async update(
    id: number,
    listing: ListingUpdate,
  ): Promise<Listing | undefined> {
    const values: Partial<ProductEntity> = {};
    if (listing.title !== undefined) values.name = listing.title;
    if (listing.description !== undefined) values.description = listing.description;
    if (listing.price !== undefined) values.price = String(listing.price);
    if (listing.categoryId !== undefined) values.categoryId = listing.categoryId;
    if (listing.location !== undefined) values.location = listing.location;
    if (listing.imageUrl !== undefined) values.imageUrl = listing.imageUrl;
    if (listing.stockQuantity !== undefined) {
      values.stockQuantity = listing.stockQuantity;
    }
    if (listing.condition !== undefined) values.condition = listing.condition;
    if (listing.status !== undefined) values.status = listing.status;

    if (Object.keys(values).length === 0) {
      return this.findById(id);
    }

    const result = await this.products.update(
      { id, saleType: 'FIXED_PRICE' },
      values,
    );
    return result.affected === 1 ? this.findById(id) : undefined;
  }

  async remove(id: number): Promise<boolean> {
    const result = await this.products.update(
      { id, saleType: 'FIXED_PRICE' },
      { status: 'REMOVED' },
    );
    return result.affected === 1;
  }

  private toListing(product: ProductEntity): Listing {
    if (product.price === null) {
      throw new InternalServerErrorException(
        `Oglas ${product.id} nema definiranu cijenu.`,
      );
    }

    return {
      id: product.id,
      sellerId: product.sellerId,
      sellerName: `${product.seller.firstName} ${product.seller.lastName}`.trim(),
      title: product.name,
      description: product.description,
      price: Number(product.price),
      categoryId: product.categoryId,
      categoryName: product.category.name,
      location: product.location,
      stockQuantity: product.stockQuantity,
      condition: product.condition,
      status: getListingStatus(product.status),
      imageUrl: product.imageUrl,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  }
}
