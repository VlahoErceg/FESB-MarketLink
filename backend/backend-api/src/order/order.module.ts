import { Module } from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { ReviewsModule } from '../review/review.module';

@Module({
  imports: [ReviewsModule],
  controllers: [OrderController],
  providers: [OrderService],
})
export class OrderModule {}
