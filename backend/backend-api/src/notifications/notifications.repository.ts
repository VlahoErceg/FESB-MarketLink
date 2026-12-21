export interface NotificationRecord {
  id: number;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationsRepository {
  findAll(userId: number): Promise<NotificationRecord[]>;
  create(userId: number, message: string): Promise<NotificationRecord>;
  markRead(userId: number, id: number): Promise<NotificationRecord | undefined>;
  markAllRead(userId: number): Promise<NotificationRecord[]>;
}

export const NOTIFICATIONS_REPOSITORY = Symbol('NOTIFICATIONS_REPOSITORY');
