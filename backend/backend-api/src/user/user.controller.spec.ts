import { Test, TestingModule } from '@nestjs/testing';
import { userController } from './user.controller';
import { userService } from './user.service';

describe('userController', () => {
  let controller: userController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [userController],
      providers: [userService],
    }).compile();

    controller = module.get<userController>(userController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

