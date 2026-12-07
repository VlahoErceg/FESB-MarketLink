import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { categoryModule } from './category/category.module';
import { listingModule } from './listing/listing.module';
import { AuthModule } from './auth/auth.module';
import { userModule } from './user/user.module';
import { AdminModule } from './admin/admin.module';
import { auctionModule } from './auction/auction.module';
import { CartModule } from './cart/cart.module';
import { OrderModule } from './order/order.module';
import { SellerModule } from './seller/seller.module';
import { ReviewsService } from './review/review.service';
import { SupportModule } from './support/support.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com
    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'backend-api',
    }),
    categoryModule,
    listingModule,
    AuthModule,
    userModule,
    AdminModule,
    auctionModule,
    CartModule,
    OrderModule,
    SellerModule,
    SupportModule,
  ],
  controllers: [AppController],
  providers: [AppService, ReviewsService],
})
export class AppModule {}




