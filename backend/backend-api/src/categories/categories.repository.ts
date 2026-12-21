import type { Category } from './entities/category.entity';

export const CATEGORIES_REPOSITORY = Symbol('CATEGORIES_REPOSITORY');

export interface CategoriesRepository {
  findAll(): Promise<Category[]>;
}
