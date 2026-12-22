import type {
  NotificationRecord,
  NotificationsRepository,
} from './notifications.repository';

export class InMemoryNotificationsRepository implements NotificationsRepository {
  private nextId = 1;
  private readonly notificationsByUser = new Map<
    number,
    NotificationRecord[]
  >();

  findAll(userId: number): Promise<NotificationRecord[]> {
    return Promise.resolve(
      (this.notificationsByUser.get(userId) ?? []).map((item) => ({
        ...item,
      })),
    );
  }

  async create(userId: number, message: string): Promise<NotificationRecord> {
    const notification: NotificationRecord = {
      id: this.nextId++,
      text: message,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const userNotifications = this.notificationsByUser.get(userId) ?? [];
    this.notificationsByUser.set(userId, [notification, ...userNotifications]);
    return { ...notification };
  }

  async markRead(
    userId: number,
    id: number,
  ): Promise<NotificationRecord | undefined> {
    const userNotifications = this.notificationsByUser.get(userId) ?? [];
    const notification = userNotifications.find((item) => item.id === id);
    if (!notification) return undefined;
    notification.read = true;
    return { ...notification };
  }

  async markAllRead(userId: number): Promise<NotificationRecord[]> {
    const userNotifications = this.notificationsByUser.get(userId) ?? [];
    for (const notification of userNotifications) notification.read = true;
    return userNotifications.map((item) => ({ ...item }));
  }
}
