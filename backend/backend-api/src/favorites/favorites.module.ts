import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { ProductEntity } from '../listings/entities/product.entity';
import { UserFavoriteEntity } from './entities/user-favorite.entity';
import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';
import { FAVORITES_REPOSITORY } from './favorites.repository';
import { InMemoryFavoritesRepository } from './in-memory-favorites.repository';
import { TypeOrmFavoritesRepository } from './typeorm-favorites.repository';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    AuthModule,
    ...(isTest ? [] : [TypeOrmModule.forFeature([UserFavoriteEntity, ProductEntity])]),
  ],
  controllers: [FavoritesController],
  providers: [
    FavoritesService,
    ...(isTest
      ? [InMemoryFavoritesRepository, { provide: FAVORITES_REPOSITORY, useExisting: InMemoryFavoritesRepository }]
      : [TypeOrmFavoritesRepository, { provide: FAVORITES_REPOSITORY, useExisting: TypeOrmFavoritesRepository }]),
  ],
})
export class FavoritesModule {}
