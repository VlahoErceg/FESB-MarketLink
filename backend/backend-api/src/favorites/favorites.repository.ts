export const FAVORITES_REPOSITORY = Symbol('FAVORITES_REPOSITORY');

export interface FavoritesRepository {
  findForUser(userId: number): Promise<number[]>;
  add(userId: number, productId: number): Promise<void>;
  remove(userId: number, productId: number): Promise<void>;
}
