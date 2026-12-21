import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { CategoriesService } from './categories.service';
import { CATEGORIES_REPOSITORY } from './categories.repository';

describe('CategoriesService', () => {
  let service: CategoriesService;
  const categoriesRepository = {
    findAll: jest.fn().mockResolvedValue([{ id: 1, name: 'Voće' }]),
  };

  beforeEach(async () => {
    categoriesRepository.findAll.mockClear();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: CATEGORIES_REPOSITORY,
          useValue: categoriesRepository,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns categories from its repository', async () => {
    await expect(service.findAll()).resolves.toEqual([
      { id: 1, name: 'Voće' },
    ]);
  });
});
