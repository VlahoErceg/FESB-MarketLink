import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { CartItemDto } from './cart-item.dto';

export class UpdateCartDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((item: CartItemDto) => item.productId)
  @ValidateNested({ each: true })
  @Type(() => CartItemDto)
  items!: CartItemDto[];
}
