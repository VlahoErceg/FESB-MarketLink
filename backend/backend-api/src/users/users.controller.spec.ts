import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AccessTokenGuard } from '../auth/access-token.guard';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: { updateProfile: jest.fn() } }],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
