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
import { ReviewService } from './review/review.service';
import { SupportModule } from './support/support.module';
import { TypeOrmModule } from '@nestjs/typeorm';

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

    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: parseInt(process.env.DB_PORT ?? '5432', 10),
      username: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASS ?? 'postgres',
      database: process.env.DB_NAME ?? 'fesb_marketlink',
      autoLoadEntities: true,
      synchronize: true, // dev only — drop before production
    }),
    categoryModule,
    listingModule,
    AuthModule,
    userModule,
    AdminModule,
    auctionModule,
    CartModule,
    OrderModule,
    SupportModule,
  ],
  controllers: [AppController],
  providers: [AppService, ReviewService],
})
export class AppModule {}




