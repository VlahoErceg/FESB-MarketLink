import { IsIn, IsOptional, IsNumber, IsString, IsNotEmpty } from 'class-validator';

export class CreateOrderDto {
  @IsIn(['cart', 'auction'])
  source: string;

  @IsNumber()
  @IsOptional()
  auctionId?: number;

  @IsString()
  @IsNotEmpty()
  shippingAddress: string;
}
