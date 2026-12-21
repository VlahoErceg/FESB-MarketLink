import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CartController } from './cart.controller';
import { COMMERCE_REPOSITORY } from './commerce.repository';
import { CommerceService } from './commerce.service';
import { InMemoryCommerceRepository } from './in-memory-commerce.repository';
import { OrdersController } from './orders.controller';
import { TypeOrmCommerceRepository } from './typeorm-commerce.repository';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [AuthModule],
  controllers: [CartController, OrdersController],
  providers: [
    CommerceService,
    ...(isTest
      ? [
          InMemoryCommerceRepository,
          {
            provide: COMMERCE_REPOSITORY,
            useExisting: InMemoryCommerceRepository,
          },
        ]
      : [
          TypeOrmCommerceRepository,
          {
            provide: COMMERCE_REPOSITORY,
            useExisting: TypeOrmCommerceRepository,
          },
        ]),
  ],
})
export class CommerceModule {}
