import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { listingService } from './listing.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { CreateReviewDto } from '../review/dto/create-review.dto';
import { ReviewService } from '../review/review.service';
import { CreateReportDto } from '../support/dto/create-report.dto';
import { SupportService } from '../support/support.service';


@Controller('listing')
export class listingController {
  constructor(
    private readonly listingService: listingService, 
    private readonly reviewsService: ReviewService,
    private readonly supportService: SupportService
  ) {}

  @Post()
  create(@Body() createListingDto: CreateListingDto) {
    return this.listingService.create(createListingDto);
  }

  @Post(':id/reports')
  reportListing(@Param('id') id: string, @Body() dto: CreateReportDto) {
    return this.supportService.reportProduct(+id, dto);
  }

  @Get()
  findAll() {
    return this.listingService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.listingService.findOne(+id);
  }

  @Get(':id/reviews')
  getReviews(@Param('id') id: string) {
    return this.reviewsService.findByProduct(+id);
  }

  @Get(':id/reviews/:reviewId')
  getReview(@Param('id') id: string, @Param('reviewId') reviewId: string) {
    return this.reviewsService.findOne(+reviewId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateListingDto: UpdateListingDto) {
    return this.listingService.update(+id, updateListingDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.listingService.remove(+id);
  }
}

