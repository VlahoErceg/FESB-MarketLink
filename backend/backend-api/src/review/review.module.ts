// reviews/reviews.module.ts
import { Module } from '@nestjs/common';
import { ReviewService } from './review.service';
import { SupportModule } from '../support/support.module';
import { ReviewController } from './review.controller';

@Module({
  imports: [ SupportModule ],
  controllers: [ReviewController],
  providers: [ReviewService],
  exports: [ReviewService],
})
export class ReviewsModule {}
