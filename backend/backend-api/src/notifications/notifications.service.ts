import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import {
  NOTIFICATIONS_REPOSITORY,
  type NotificationsRepository,
} from './notifications.repository';

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(NOTIFICATIONS_REPOSITORY)
    private readonly notifications: NotificationsRepository,
  ) {}

  findAll(user: PublicUser) {
    return this.notifications.findAll(user.id);
  }

  create(user: PublicUser, message: string) {
    return this.notifications.create(user.id, message.trim());
  }

  async markRead(user: PublicUser, notificationId: number) {
    const notification = await this.notifications.markRead(
      user.id,
      notificationId,
    );
    if (!notification) {
      throw new NotFoundException('Obavijest nije pronađena.');
    }
    return notification;
  }

  markAllRead(user: PublicUser) {
    return this.notifications.markAllRead(user.id);
  }
}
