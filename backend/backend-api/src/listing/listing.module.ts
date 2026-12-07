import { Module } from '@nestjs/common';
import { listingService } from './listing.service';
import { listingController } from './listing.controller';
import { ReviewsModule } from '../review/review.module'
import { SupportModule } from '../support/support.module';

@Module({
  imports: [ReviewsModule, SupportModule],
  controllers: [listingController],
  providers: [listingService],
})
export class listingModule {}

