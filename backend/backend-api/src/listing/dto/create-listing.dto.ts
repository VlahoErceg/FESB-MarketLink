import { IsString, IsNotEmpty, IsNumber, IsInt, IsOptional, Min, IsIn } from 'class-validator';

export class CreateListingDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  description: string;

  @IsIn(['FIXED_PRICE', 'AUCTION'])
  saleType: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @IsInt()
  @Min(0)
  stockQuantity: number;

  @IsInt()
  categoryId: number;

  @IsString()
  location: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}
