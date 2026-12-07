import { Controller, Get, Post, Body, Patch, Put, Param, Delete, UseGuards } from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { SellerGuard } from '../common/guards/seller/seller.guard'
import { CreateReviewDto } from '../review/dto/create-review.dto';
import { ReviewService } from '../review/review.service';


@Controller('order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly reviewsService: ReviewService,
  ) {}

  @Post()
  create(@Body() createOrderDto: CreateOrderDto) {
    return this.orderService.create(createOrderDto);
  }

  @Post(':id/payments')
  initiatePayment(@Param('id') id: string) {
    return this.orderService.initiatePayment(+id);
  }

  @Post(':id/items/:itemId/returns')
  requestReturn(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.orderService.requestReturn(+id, +itemId);
  }

  // order.controller.ts — add:
  @Post(':id/items/:itemId/reviews')
  createReview(@Param('id') id: string, @Param('itemId') itemId: string, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(+id, +itemId, dto);
  }

  @Get()
  findAll() {
    return this.orderService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.orderService.findOne(+id);
  }

  @Get(':id/items')
  findItems(@Param('id') id: string) {
    return this.orderService.findItems(+id);
  }

  @Get(':id/payments')
  getPayments(@Param('id') id: string) {
    return this.orderService.getPayments(+id);
  }

  @Get(':id/shipment')
  getShipment(@Param('id') id: string) {
    return this.orderService.getShipment(+id);
  }

  @UseGuards(SellerGuard)
  @Put(':id/shipment')
  markShipped(@Param('id') id: string) {
    return this.orderService.markShipped(+id);
  }

  @UseGuards(SellerGuard)
  @Put(':id/shipment/deliver')
  markDelivered(@Param('id') id: string) {
    return this.orderService.markDelivered(+id);
  }

  @Get(':id/items/:itemId/returns')
  getReturnStatus(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.orderService.getReturnStatus(+id, +itemId);
  }

  @UseGuards(SellerGuard)
  @Put(':id/items/:itemId/returns')
  confirmReceipt(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.orderService.confirmReceipt(+id, +itemId);
  }
  
  @Put(':id/cancel')
  cancelOrder(@Param('id') id: string) {
    return this.orderService.cancelOrder(+id);
  }

}
