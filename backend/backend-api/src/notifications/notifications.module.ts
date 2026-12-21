import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { InMemoryNotificationsRepository } from './in-memory-notifications.repository';
import { NOTIFICATIONS_REPOSITORY } from './notifications.repository';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { TypeOrmNotificationsRepository } from './typeorm-notifications.repository';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    ...(isTest
      ? [
          InMemoryNotificationsRepository,
          {
            provide: NOTIFICATIONS_REPOSITORY,
            useExisting: InMemoryNotificationsRepository,
          },
        ]
      : [
          TypeOrmNotificationsRepository,
          {
            provide: NOTIFICATIONS_REPOSITORY,
            useExisting: TypeOrmNotificationsRepository,
          },
        ]),
  ],
})
export class NotificationsModule {}
