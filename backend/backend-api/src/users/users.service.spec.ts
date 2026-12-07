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

  it('returns the authenticated user profile without its password hash', async () => {
    const profile = await service.getProfile(1);

    expect(profile).toMatchObject({
      id: 1,
      email: 'kupac@marketlink.test',
      roles: ['buyer'],
    });
    expect(profile).not.toHaveProperty('passwordHash');
  });
});
