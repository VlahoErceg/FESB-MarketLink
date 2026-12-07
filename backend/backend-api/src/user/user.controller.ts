import { Controller, Get, Put, Param, Body, ParseIntPipe, Post, Req } from '@nestjs/common';
import { userService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';
import type { Request } from 'express';

@Controller('user')
export class userController {
  constructor(private readonly userService: userService) {}

  @Get('me')
  getProfile() {
    return this.userService.getProfile(1);
  }

  // users.controller.ts — add:
  @Get('me/notifications')
  getNotifications() {
    return this.userService.getNotifications();
  }

  @Get('me/notifications/unread/count')
  getUnreadCount() {
    return this.userService.getUnreadCount();
  }

  @Put('me')
  updateProfile(@Body() dto: UpdateUserDto) {
    return this.userService.updateProfile(1, dto);
  }

  @Put('me/notifications/:id/read')
  markNotificationRead(@Req() req: Request, @Param('id') id: string) {
    return this.userService.markNotificationRead((req as any).user.id, +id);
  }

  @Post('seller-request')
  requestSellerRole(@Req() req: Request) {
    return this.userService.requestSellerRole((req as any).user.id);
  }

  @Get('seller-request')
  getSellerRequest(@Req() req: Request) {
    return this.userService.getSellerRequest((req as any).user.id);
  }

}

