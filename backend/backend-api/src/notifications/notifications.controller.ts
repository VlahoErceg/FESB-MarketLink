import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { PublicUser } from '../auth/auth.types';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles('buyer', 'seller', 'admin')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  findAll(@CurrentUser() user: PublicUser) {
    return this.notifications.findAll(user);
  }

  @Post()
  create(
    @CurrentUser() user: PublicUser,
    @Body() createNotificationDto: CreateNotificationDto,
  ) {
    return this.notifications.create(user, createNotificationDto.message);
  }

  @Patch('read-all')
  markAllRead(@CurrentUser() user: PublicUser) {
    return this.notifications.markAllRead(user);
  }

  @Patch(':id/read')
  markRead(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.notifications.markRead(user, id);
  }
}
