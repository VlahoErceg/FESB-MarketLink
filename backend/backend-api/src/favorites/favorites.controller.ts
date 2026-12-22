import { Controller, Delete, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { PublicUser } from '../auth/auth.types';
import { FavoritesService } from './favorites.service';

@ApiTags('favorites')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  findForUser(@CurrentUser() user: PublicUser) {
    return this.favorites.findForUser(user.id);
  }

  @Post(':productId')
  add(@CurrentUser() user: PublicUser, @Param('productId', ParseIntPipe) productId: number) {
    return this.favorites.add(user.id, productId);
  }

  @Delete(':productId')
  remove(@CurrentUser() user: PublicUser, @Param('productId', ParseIntPipe) productId: number) {
    return this.favorites.remove(user.id, productId);
  }
}
