import { Module } from '@nestjs/common';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';
import { AuthModule } from '../auth/auth.module';
import { InMemoryListingsRepository } from './in-memory-listings.repository';
import { LISTINGS_REPOSITORY } from './listings.repository';

@Module({
  imports: [AuthModule],
  controllers: [ListingsController],
  providers: [
    ListingsService,
    InMemoryListingsRepository,
    {
      provide: LISTINGS_REPOSITORY,
      useExisting: InMemoryListingsRepository,
    },
  ],
  exports: [LISTINGS_REPOSITORY],
})
export class ListingsModule {}
