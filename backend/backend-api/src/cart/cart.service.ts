import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

@Injectable()
export class CartService {
  getCart() {
    return `This action returns the current cart`;
  }

  addItem(dto: CreateCartDto) {
    return `This action adds an item to the cart`;
  }

  updateItem(id: number, dto: UpdateCartDto) {
    return `This action updates cart item ${id}`;
  }

  removeItem(id: number) {
    return `This action removes cart item ${id}`;
  }

  clearCart() {
    return `This action clears the entire cart`;
  }
}
