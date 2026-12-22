import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AuctionsController } from './auctions.controller';
import { AUCTIONS_REPOSITORY } from './auctions.repository';
import { AuctionsService } from './auctions.service';
import { InMemoryAuctionsRepository } from './in-memory-auctions.repository';
import { TypeOrmAuctionsRepository } from './typeorm-auctions.repository';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [AuthModule],
  controllers: [AuctionsController],
  providers: [
    AuctionsService,
    ...(isTest
      ? [
          InMemoryAuctionsRepository,
          {
            provide: AUCTIONS_REPOSITORY,
            useExisting: InMemoryAuctionsRepository,
          },
        ]
      : [
          TypeOrmAuctionsRepository,
          {
            provide: AUCTIONS_REPOSITORY,
            useExisting: TypeOrmAuctionsRepository,
          },
        ]),
  ],
})
export class AuctionsModule {}
