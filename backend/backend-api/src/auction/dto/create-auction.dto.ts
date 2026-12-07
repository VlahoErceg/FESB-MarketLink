import { IsNumber, Min, IsDateString } from 'class-validator';

export class CreateAuctionDto {
  @IsNumber()
  @Min(1)
  startingPrice: number;

  @IsNumber()
  @Min(1)
  minimumIncrement: number;

  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;
}
