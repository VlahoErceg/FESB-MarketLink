import { Injectable } from '@nestjs/common';

@Injectable()
export class userService {
  getProfile(userId: number) {
    return `This action returns the user profile with id: ${userId}`;
  }

  getNotifications() {
    return `This action returns notifications for the current user`;
  }

  getUnreadCount() {
    return `This action returns the unread notification count`;
  }

  updateProfile(userId: number, dto: any) {
    return `This action updates the user profile with id: ${userId}`;
  }

  markNotificationRead(userId: number, notificatonId: number) {
    return `Mark notification ${notificatonId} as read for user ${userId}`;
  }

  requestSellerRole(userId: number){
    return `Seller role requested for user ${userId}`;
  }

  getSellerRequest(userId: number) {
    return `Seller role status for user ${userId}`;
  }
  
}

