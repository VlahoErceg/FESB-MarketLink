import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Put } from '@nestjs/common';
import { auctionervice } from './auction.service';
import { CreateAuctionDto } from './dto/create-auction.dto';
import { UpdateAuctionDto } from './dto/update-auction.dto';
import { SellerGuard } from '../common/guards/seller/seller.guard';

@Controller('listing')
export class auctionController {
  constructor(private readonly auctionervice: auctionervice) {}

  @Get(':id/auction')
  getCurrentAuction(@Param('id') id: string) {
    return this.auctionervice.getCurrentAuction(+id);
  }

  @UseGuards(SellerGuard)
  @Post(':id/auction')
  create(
    @Param('id') id: string,
    @Body() createAuctionDto: CreateAuctionDto,
  ) {
    return this.auctionervice.create(+id, createAuctionDto);
  }

  @UseGuards(SellerGuard)
  @Put(':id/auction')
  update(
    @Param('id') id: string,
    @Body() updateAuctionDto: UpdateAuctionDto,
  ) {
    return this.auctionervice.update(+id, updateAuctionDto);
  }

  @UseGuards(SellerGuard)
  @Delete(':id/auction')
  remove(@Param('id') id: string) {
    return this.auctionervice.remove(+id);
  }
}



