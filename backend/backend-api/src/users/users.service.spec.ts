import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { AuthModule } from '../auth/auth.module';

describe('UsersService', () => {
  let service: UsersService;
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [AuthModule],
      providers: [UsersService],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('updates the authenticated user profile without exposing its password hash', async () => {
    const profile = await service.updateProfile(1, { firstName: '  Ivana  ' });

    expect(profile).toMatchObject({
      id: 1,
      email: 'kupac@marketlink.test',
      firstName: 'Ivana',
      roles: ['buyer'],
    });
    expect(profile).not.toHaveProperty('passwordHash');
  });
});
