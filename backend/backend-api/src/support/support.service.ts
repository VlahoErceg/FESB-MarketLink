import { Injectable } from '@nestjs/common';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { CreateTicketDto } from './dto/create-ticket.dto';

@Injectable()
export class SupportService {
  createTicket(dto: CreateTicketDto) {
    return `This action creates a support ticket`;
  }

  getTickets() {
    return `This action returns tickets for the current user`;
  }

  getTicket(id: number) {
    return `This action returns ticket ${id}`;
  }

  reportProduct(productId: number, dto: CreateReportDto) {
    return `This action reports product ${productId}`;
  }

  reportReview(reviewId: number, dto: CreateReportDto) {
    return `This action reports review ${reviewId}`;
  }

  listReports() {
    return `This action returns all reports`;
  }

  updateReport(id: number, dto: UpdateReportDto) {
    return `This action updates report ${id}`;
  }
}
