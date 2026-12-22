import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { PublicUser } from '../auth/auth.types';
import { CheckoutDto } from './dto/checkout.dto';
import { CommerceService } from './commerce.service';

@Controller('orders')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly commerce: CommerceService) {}

  @Get()
  @Roles('buyer', 'seller', 'admin')
  getOrders(@CurrentUser() user: PublicUser) {
    return this.commerce.getOrders(user);
  }

  @Post('checkout')
  @Roles('buyer')
  checkout(@CurrentUser() user: PublicUser, @Body() checkoutDto: CheckoutDto) {
    return this.commerce.checkout(
      user,
      checkoutDto.shippingAddress,
      checkoutDto.idempotencyKey,
    );
  }

  @Post(':id/cancel')
  @Roles('buyer', 'admin')
  cancelOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: PublicUser,
  ) {
    return this.commerce.cancelOrder(id, user);
  }
}
