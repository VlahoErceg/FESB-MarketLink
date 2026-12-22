import { Injectable } from '@nestjs/common';
import type { FavoritesRepository } from './favorites.repository';

@Injectable()
export class InMemoryFavoritesRepository implements FavoritesRepository {
  private readonly favorites = new Map<number, Set<number>>();

  async findForUser(userId: number): Promise<number[]> {
    return [...(this.favorites.get(userId) ?? [])];
  }

  async add(userId: number, productId: number): Promise<void> {
    const productIds = this.favorites.get(userId) ?? new Set<number>();
    productIds.add(productId);
    this.favorites.set(userId, productIds);
  }

  async remove(userId: number, productId: number): Promise<void> {
    this.favorites.get(userId)?.delete(productId);
  }
}
