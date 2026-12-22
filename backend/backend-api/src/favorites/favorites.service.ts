import { Inject, Injectable } from '@nestjs/common';
import { FAVORITES_REPOSITORY, type FavoritesRepository } from './favorites.repository';

@Injectable()
export class FavoritesService {
  constructor(
    @Inject(FAVORITES_REPOSITORY)
    private readonly favorites: FavoritesRepository,
  ) {}

  findForUser(userId: number): Promise<number[]> {
    return this.favorites.findForUser(userId);
  }

  async add(userId: number, productId: number): Promise<{ productId: number }> {
    await this.favorites.add(userId, productId);
    return { productId };
  }

  async remove(userId: number, productId: number): Promise<{ productId: number }> {
    await this.favorites.remove(userId, productId);
    return { productId };
  }
}
