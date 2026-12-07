import { IsIn, IsOptional, IsString } from 'class-validator';

export class ReviewSellerDto {
  @IsIn(['approved', 'rejected'])
  status: string;

  @IsString()
  @IsOptional()
  reason?: string;
}
