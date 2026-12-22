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
import { AuctionCheckoutDto } from './dto/auction-checkout.dto';
import { CreateAuctionDto } from './dto/create-auction.dto';
import { PlaceBidDto } from './dto/place-bid.dto';
import { AuctionsService } from './auctions.service';

@Controller('auctions')
export class AuctionsController {
  constructor(private readonly auctions: AuctionsService) {}

  @Get()
  findAll() {
    return this.auctions.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.auctions.findById(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('seller')
  create(
    @CurrentUser() user: PublicUser,
    @Body() createAuctionDto: CreateAuctionDto,
  ) {
    return this.auctions.create(user, {
      ...createAuctionDto,
      description: createAuctionDto.description ?? '',
    });
  }

  @Post(':id/bids')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('buyer')
  placeBid(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: PublicUser,
    @Body() placeBidDto: PlaceBidDto,
  ) {
    return this.auctions.placeBid(id, user, placeBidDto.amount);
  }

  @Post(':id/buy-now')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('buyer')
  buyNow(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: PublicUser,
    @Body() checkoutDto: AuctionCheckoutDto,
  ) {
    return this.auctions.buyNow(
      id,
      user,
      checkoutDto.shippingAddress,
      checkoutDto.idempotencyKey,
    );
  }

  @Post(':id/checkout')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('buyer')
  checkoutWinningBid(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: PublicUser,
    @Body() checkoutDto: AuctionCheckoutDto,
  ) {
    return this.auctions.checkoutWinningBid(
      id,
      user,
      checkoutDto.shippingAddress,
      checkoutDto.idempotencyKey,
    );
  }
}
