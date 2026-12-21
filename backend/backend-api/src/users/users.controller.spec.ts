import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { USERS_REPOSITORY } from '../auth/users.repository';
import { AuthModule } from '../auth/auth.module';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AuthModule],
      controllers: [UsersController],
      providers: [
        UsersService,
        {
          provide: USERS_REPOSITORY,
          useValue: { updateProfile: jest.fn() },
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
