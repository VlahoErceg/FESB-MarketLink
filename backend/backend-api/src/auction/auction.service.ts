import { Injectable } from '@nestjs/common';
import { CreateAuctionDto } from './dto/create-auction.dto';
import { UpdateAuctionDto } from './dto/update-auction.dto';
import { PlaceBidDto } from './dto/place-bid.dto';

@Injectable()
export class auctionervice {
  getCurrentAuction(productId: number) {
    return `This action returns the active auction for product ${productId}`;
  }

  create(productId: number, createAuctionDto: CreateAuctionDto) {
    return `This action creates an auction for product ${productId}`;
  }

  update(productId: number, updateAuctionDto: UpdateAuctionDto) {
    return `This action updates the auction for product ${productId}`;
  }

  remove(productId: number) {
    return `This action cancels the auction for product ${productId}`;
  }

  placeBid(auctionId: number, dto: PlaceBidDto) {
    return `This action places a bid of ${dto.amount} on auction ${auctionId}`;
  }

  getBids(auctionId: number) {
    return `This action returns bid history for auction ${auctionId}`;
  }

  getOffer(auctionId: number) {
    return `This action returns the current offer status for auction ${auctionId}`;
  }

  acceptOffer(auctionId: number) {
    return `This action accepts the offer on auction ${auctionId} and starts checkout`;
  }

}


