import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { PublicUser } from '../auth/auth.types';
import { CommerceService } from './commerce.service';
import { UpdateCartDto } from './dto/update-cart.dto';

@Controller('cart')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles('buyer', 'seller', 'admin')
export class CartController {
  constructor(private readonly commerce: CommerceService) {}

  @Get()
  getCart(@CurrentUser() user: PublicUser) {
    return this.commerce.getCart(user);
  }

  @Put()
  saveCart(
    @CurrentUser() user: PublicUser,
    @Body() updateCartDto: UpdateCartDto,
  ) {
    return this.commerce.saveCart(user, updateCartDto.items);
  }

  @Post('merge')
  mergeCart(
    @CurrentUser() user: PublicUser,
    @Body() updateCartDto: UpdateCartDto,
  ) {
    return this.commerce.mergeCart(user, updateCartDto.items);
  }
}
