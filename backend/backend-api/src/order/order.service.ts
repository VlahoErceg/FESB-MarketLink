import { Injectable } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrderService {
  create(createOrderDto: CreateOrderDto) {
    return 'This action adds a new order';
  }

  initiatePayment(id: number) {
    return `This action initiates payment for order ${id}`;
  }

  requestReturn(orderId: number, itemId: number) {
    return `This action requests a return for item ${itemId} in order ${orderId}`;
  }

  findAll() {
    return `This action returns all order`;
  }

  findOne(id: number) {
    return `This action returns a #${id} order`;
  }

  findItems(id: number) {
    return `This action returns items for order ${id}`;
  }

  getPayments(id: number) {
    return `This action returns payment history for order ${id}`;
  }

  getShipment(orderId: number) {
    return `This action returns shipment details for order ${orderId}`;
  }

  markShipped(id: number) {
    return `This action marks order ${id} as shipped`;
  }

  markDelivered(id: number) {
    return `This action marks order ${id} as delivered`;
  }

  getReturnStatus(orderId: number, itemId: number) {
    return `This action returns the return status for item ${itemId} in order ${orderId}`;
  }

  // order.service.ts
  confirmReceipt(orderId: number, itemId: number) {
    return `This action confirms receipt of return for item ${itemId} in order ${orderId}`;
  }

  cancelOrder(id: number) {
    return `This action cancels order ${id}`;
  }
  
}
