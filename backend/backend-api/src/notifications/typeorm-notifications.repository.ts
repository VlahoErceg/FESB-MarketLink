import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type {
  NotificationRecord,
  NotificationsRepository,
} from './notifications.repository';

type NotificationRow = {
  id: number;
  text: string;
  createdAt: Date | string;
  read: boolean;
};

@Injectable()
export class TypeOrmNotificationsRepository implements NotificationsRepository {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findAll(userId: number): Promise<NotificationRecord[]> {
    const rows = (await this.dataSource.query(
      `SELECT notification_id AS id,
              message AS text,
              created_at AS "createdAt",
              is_read AS read
       FROM public.notifications
       WHERE user_id = $1
       ORDER BY created_at DESC, notification_id DESC`,
      [userId],
    )) as NotificationRow[];
    return rows.map((row) => this.mapNotification(row));
  }

  async create(userId: number, message: string): Promise<NotificationRecord> {
    const rows = (await this.dataSource.query(
      `INSERT INTO public.notifications (user_id, title, message)
       VALUES ($1, 'MarketLink', $2)
       RETURNING notification_id AS id,
                 message AS text,
                 created_at AS "createdAt",
                 is_read AS read`,
      [userId, message],
    )) as NotificationRow[];
    return this.mapNotification(rows[0]);
  }

  async markRead(
    userId: number,
    id: number,
  ): Promise<NotificationRecord | undefined> {
    const rows = (await this.dataSource.query(
      `UPDATE public.notifications
       SET is_read = true
       WHERE notification_id = $1 AND user_id = $2
       RETURNING notification_id AS id,
                 message AS text,
                 created_at AS "createdAt",
                 is_read AS read`,
      [id, userId],
    )) as NotificationRow[];
    return rows[0] ? this.mapNotification(rows[0]) : undefined;
  }

  async markAllRead(userId: number): Promise<NotificationRecord[]> {
    const rows = (await this.dataSource.query(
      `UPDATE public.notifications
       SET is_read = true
       WHERE user_id = $1
       RETURNING notification_id AS id,
                 message AS text,
                 created_at AS "createdAt",
                 is_read AS read`,
      [userId],
    )) as NotificationRow[];
    return rows.map((row) => this.mapNotification(row));
  }

  private mapNotification(row: NotificationRow): NotificationRecord {
    return {
      id: row.id,
      text: row.text,
      createdAt: new Date(row.createdAt).toISOString(),
      read: row.read,
    };
  }
}
