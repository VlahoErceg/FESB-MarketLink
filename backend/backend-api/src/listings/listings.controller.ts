import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ListingsService } from './listings.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { PublicUser } from '../auth/auth.types';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('seller', 'admin')
  create(
    @Body() createListingDto: CreateListingDto,
    @CurrentUser() user: PublicUser,
  ) {
    return this.listingsService.create(createListingDto, user);
  }

  @Get()
  findAll() {
    return this.listingsService.findAll();
  }

  @Get('manage')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('seller', 'admin')
  findForManagement(@CurrentUser() user: PublicUser) {
    return this.listingsService.findForManagement(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.listingsService.findOne(+id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('seller', 'admin')
  update(
    @Param('id') id: string,
    @Body() updateListingDto: UpdateListingDto,
    @CurrentUser() user: PublicUser,
  ) {
    return this.listingsService.update(+id, updateListingDto, user);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('seller', 'admin')
  remove(@Param('id') id: string, @CurrentUser() user: PublicUser) {
    return this.listingsService.remove(+id, user);
  }
}
