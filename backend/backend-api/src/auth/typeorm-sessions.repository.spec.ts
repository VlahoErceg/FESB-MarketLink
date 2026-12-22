import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { SessionEntity } from './entities/session.entity';
import { TypeOrmSessionsRepository } from './typeorm-sessions.repository';

describe('TypeOrmSessionsRepository', () => {
  let repository: TypeOrmSessionsRepository;
  let module: TestingModule;
  const sessionStore = {
    create: jest.fn((session: Partial<SessionEntity>) => session),
    save: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };
  const tokenHash = (token: string) =>
    createHash('sha256').update(token).digest('hex');

  beforeEach(async () => {
    sessionStore.create.mockClear();
    sessionStore.save.mockClear();
    sessionStore.findOneBy.mockReset();
    sessionStore.delete.mockClear();
    module = await Test.createTestingModule({
      providers: [
        TypeOrmSessionsRepository,
        {
          provide: getRepositoryToken(SessionEntity),
          useValue: sessionStore,
        },
      ],
    }).compile();
    repository = module.get(TypeOrmSessionsRepository);
  });

  afterEach(async () => {
    await module.close();
  });

  it('stores only a token hash and uses it to find and revoke sessions', async () => {
    const token = 'random-bearer-token';
    sessionStore.findOneBy.mockResolvedValue({ userId: 42 });

    await repository.create(token, 42);
    await expect(repository.findUserId(token)).resolves.toBe(42);
    await repository.revoke(token);

    expect(sessionStore.create).toHaveBeenCalledWith({
      tokenHash: tokenHash(token),
      userId: 42,
    });
    expect(sessionStore.findOneBy).toHaveBeenCalledWith({
      tokenHash: tokenHash(token),
    });
    expect(sessionStore.delete).toHaveBeenCalledWith({
      tokenHash: tokenHash(token),
    });
    expect(sessionStore.create).not.toHaveBeenCalledWith(
      expect.objectContaining({ token }),
    );
  });
});
