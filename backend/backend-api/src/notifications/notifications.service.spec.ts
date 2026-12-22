import { NotFoundException } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.types';
import { InMemoryNotificationsRepository } from './in-memory-notifications.repository';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  const firstUser: PublicUser = {
    id: 4,
    email: 'first@marketlink.test',
    firstName: 'First',
    lastName: 'Buyer',
    roles: ['buyer'],
  };
  const secondUser: PublicUser = {
    ...firstUser,
    id: 5,
    email: 'second@marketlink.test',
  };
  const repository = new InMemoryNotificationsRepository();
  const service = new NotificationsService(repository);

  it('keeps notifications and read state scoped to each account', async () => {
    const firstNotification = await service.create(
      firstUser,
      '  Narudžba potvrđena.  ',
    );
    const secondNotification = await service.create(
      secondUser,
      'Moja obavijest.',
    );

    expect(firstNotification.text).toBe('Narudžba potvrđena.');
    await service.markAllRead(firstUser);

    await expect(service.findAll(firstUser)).resolves.toMatchObject([
      { id: firstNotification.id, read: true },
    ]);
    await expect(service.findAll(secondUser)).resolves.toMatchObject([
      { id: secondNotification.id, read: false },
    ]);
  });

  it('does not allow reading another account’s notification', async () => {
    const notification = await service.create(firstUser, 'Privatno.');

    await expect(
      service.markRead(secondUser, notification.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
