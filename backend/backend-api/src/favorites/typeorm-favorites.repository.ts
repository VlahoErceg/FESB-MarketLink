import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductEntity } from '../listings/entities/product.entity';
import { UserFavoriteEntity } from './entities/user-favorite.entity';
import type { FavoritesRepository } from './favorites.repository';

@Injectable()
export class TypeOrmFavoritesRepository implements FavoritesRepository {
  constructor(
    @InjectRepository(UserFavoriteEntity)
    private readonly favorites: Repository<UserFavoriteEntity>,
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
  ) {}

  async findForUser(userId: number): Promise<number[]> {
    const favorites = await this.favorites.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return favorites.map(({ productId }) => productId);
  }

  async add(userId: number, productId: number): Promise<void> {
    const productExists = await this.products.existsBy({ id: productId });
    if (!productExists) {
      throw new NotFoundException('Proizvod nije pronađen.');
    }
    await this.favorites
      .createQueryBuilder()
      .insert()
      .into(UserFavoriteEntity)
      .values({ userId, productId })
      .orIgnore()
      .execute();
  }

  async remove(userId: number, productId: number): Promise<void> {
    await this.favorites.delete({ userId, productId });
  }
}
