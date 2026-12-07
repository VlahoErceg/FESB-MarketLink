import { Controller, Get, Post, Put, Body, Param } from '@nestjs/common';
import { auctionervice } from './auction.service';
import { PlaceBidDto } from './dto/place-bid.dto';

@Controller('auction')
export class BidsController {
  constructor(private readonly auctionervice: auctionervice) {}

  @Post(':id/bids')
  placeBid(
    @Param('id') id: string,
    @Body() dto: PlaceBidDto,
  ) {
    return this.auctionervice.placeBid(+id, dto);
  }

  @Get(':id/bids')
  getBids(@Param('id') id: string) {
    return this.auctionervice.getBids(+id);
  }
  @Get(':id/offer')
  getOffer(@Param('id') id: string) {
    return this.auctionervice.getOffer(+id);
  }

  @Put(':id/offer/accept')
  acceptOffer(@Param('id') id: string) {
    return this.auctionervice.acceptOffer(+id);
  }
}


