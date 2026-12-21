import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { AuthModule } from '../auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { CATEGORIES_REPOSITORY } from './categories.repository';
import { InMemoryCategoriesRepository } from './in-memory-categories.repository';
import { TypeOrmCategoriesRepository } from './typeorm-categories.repository';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    AuthModule,
    ...(isTest ? [] : [TypeOrmModule.forFeature([Category])]),
  ],
  controllers: [CategoriesController],
  providers: [
    CategoriesService,
    ...(isTest
      ? [
          InMemoryCategoriesRepository,
          {
            provide: CATEGORIES_REPOSITORY,
            useExisting: InMemoryCategoriesRepository,
          },
        ]
      : [
          TypeOrmCategoriesRepository,
          {
            provide: CATEGORIES_REPOSITORY,
            useExisting: TypeOrmCategoriesRepository,
          },
        ]),
  ],
})
export class CategoriesModule {}
