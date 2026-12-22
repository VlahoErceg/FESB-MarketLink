import { FavoritesService } from './favorites.service';
import { InMemoryFavoritesRepository } from './in-memory-favorites.repository';

describe('FavoritesService', () => {
  let service: FavoritesService;

  beforeEach(() => {
    service = new FavoritesService(new InMemoryFavoritesRepository());
  });

  it('stores favorites separately for each user', async () => {
    await service.add(10, 4);
    await service.add(10, 9);
    await service.add(11, 6);

    await expect(service.findForUser(10)).resolves.toEqual([4, 9]);
    await expect(service.findForUser(11)).resolves.toEqual([6]);
  });

  it('returns a consistent state when a favorite is added twice', async () => {
    await service.add(10, 4);
    await service.add(10, 4);

    await expect(service.findForUser(10)).resolves.toEqual([4]);
  });

  it('removes a favorite only from the selected user', async () => {
    await service.add(10, 4);
    await service.add(11, 4);
    await service.remove(10, 4);

    await expect(service.findForUser(10)).resolves.toEqual([]);
    await expect(service.findForUser(11)).resolves.toEqual([4]);
  });
});
