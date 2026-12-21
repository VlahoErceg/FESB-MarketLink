import { Module } from '@nestjs/common';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';
import { AuthModule } from '../auth/auth.module';
import { InMemoryListingsRepository } from './in-memory-listings.repository';
import { LISTINGS_REPOSITORY } from './listings.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductEntity } from './entities/product.entity';
import { TypeOrmListingsRepository } from './typeorm-listings.repository';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    AuthModule,
    ...(isTest ? [] : [TypeOrmModule.forFeature([ProductEntity])]),
  ],
  controllers: [ListingsController],
  providers: [
    ListingsService,
    ...(isTest
      ? [
          InMemoryListingsRepository,
          {
            provide: LISTINGS_REPOSITORY,
            useExisting: InMemoryListingsRepository,
          },
        ]
      : [
          TypeOrmListingsRepository,
          {
            provide: LISTINGS_REPOSITORY,
            useExisting: TypeOrmListingsRepository,
          },
        ]),
  ],
  exports: [LISTINGS_REPOSITORY],
})
export class ListingsModule {}
