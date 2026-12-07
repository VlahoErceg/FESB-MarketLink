import { IsIn, IsOptional, IsNumber } from 'class-validator';

export class CreateOrderDto {
  @IsIn(['cart', 'auction'])
  source: string;

  @IsNumber()
  @IsOptional()
  auctionId?: number;
}
