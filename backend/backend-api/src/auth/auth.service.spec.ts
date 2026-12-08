import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { AuthModule } from './auth.module';

describe('AuthService', () => {
  let service: AuthService;
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [AuthModule],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('authenticates seeded users without returning password hashes', async () => {
    const result = await service.login({
      email: 'kupac@marketlink.test',
      password: 'Kupac123!',
    });

    expect(result.user).toMatchObject({
      email: 'kupac@marketlink.test',
      roles: ['buyer'],
    });
    expect(result).toHaveProperty('accessToken');
    expect(result.user).not.toHaveProperty('passwordHash');
    await expect(service.findUserByToken(result.accessToken)).resolves.toMatchObject({
      id: result.user.id,
    });
  });

  it('rejects invalid credentials', async () => {
    await expect(
      service.login({
        email: 'kupac@marketlink.test',
        password: 'invalid-password',
      }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('registers buyers and invalidates their sessions on logout', async () => {
    const result = await service.register({
      email: 'new@marketlink.test',
      password: 'Password123!',
      firstName: 'Novi',
      lastName: 'Kupac',
    });

    expect(result.user.roles).toEqual(['buyer']);
    await expect(service.findUserByToken(result.accessToken)).resolves.toBeDefined();

    await service.logout(result.accessToken);
    await expect(service.findUserByToken(result.accessToken)).resolves.toBeUndefined();
  });

  it('rejects duplicate email addresses', async () => {
    await expect(
      service.register({
        email: 'KUPAC@marketlink.test',
        password: 'Password123!',
        firstName: 'Dupli',
        lastName: 'Kupac',
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
});
