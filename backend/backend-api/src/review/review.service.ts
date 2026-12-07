import { Injectable } from '@nestjs/common';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewService {
  create(orderId: number, itemId: number, dto: CreateReviewDto) {
    return `This action creates a review for item ${itemId} in order ${orderId}`;
  }

  findByProduct(productId: number) {
    return `This action returns reviews for product ${productId}`;
  }

  findOne(id: number) {
    return `This action returns review ${id}`;
  }
}
