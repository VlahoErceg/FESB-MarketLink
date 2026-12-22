import { IsNotEmpty, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class AuctionCheckoutDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(500)
  shippingAddress!: string;

  @IsUUID()
  idempotencyKey!: string;
}
