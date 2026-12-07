import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ReviewService } from './review.service';
import { SupportService } from '../support/support.service';
import { CreateReportDto } from '../support/dto/create-report.dto';

@Controller('reviews')
export class ReviewController {
  constructor(
    private readonly reviewService: ReviewService,
    private readonly supportService: SupportService,
  ) {}

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reviewService.findOne(+id);
  }

  @Post(':id/reports')
  reportReview(@Param('id') id: string, @Body() dto: CreateReportDto) {
    return this.supportService.reportReview(+id, dto);
  }
}
