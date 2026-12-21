import { Injectable } from '@nestjs/common';
import type { Category } from './entities/category.entity';
import type { CategoriesRepository } from './categories.repository';

@Injectable()
export class InMemoryCategoriesRepository implements CategoriesRepository {
  private readonly categories: Category[] = [
    { id: 910001, name: 'Lokalni proizvodi' },
    { id: 910002, name: 'Voće i povrće' },
    { id: 910003, name: 'Med i mliječni proizvodi' },
    { id: 910004, name: 'Rukotvorine' },
    { id: 910005, name: 'Maslinovo ulje' },
  ];

  async findAll(): Promise<Category[]> {
    return this.categories.map((category) => ({ ...category }));
  }
}
