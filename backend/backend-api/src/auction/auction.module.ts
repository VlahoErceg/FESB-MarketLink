import { Module } from '@nestjs/common';
import { auctionervice } from './auction.service';
import { auctionController } from './auction.controller';
import { BidsController } from './bid.controller';

@Module({
  controllers: [auctionController, BidsController],
  providers: [auctionervice],
})
export class auctionModule {}


