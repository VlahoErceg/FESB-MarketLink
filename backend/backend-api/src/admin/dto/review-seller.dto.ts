import { IsIn, IsOptional, IsString } from 'class-validator';

export class ReviewSellerDto {
  @IsIn(['APPROVED', 'REJECTED'])
  status: string;

  @IsString()
  @IsOptional()
  reason?: string;
}
