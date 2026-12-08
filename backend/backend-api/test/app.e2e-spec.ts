import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('registers a buyer, authenticates profile requests, and logs out', async () => {
    const registration = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'new-user@marketlink.test',
        password: 'Password123!',
        firstName: 'Novi',
        lastName: 'Korisnik',
      })
      .expect(201);
    const token = registration.body.accessToken as string;

    expect(registration.body.user.roles).toEqual(['buyer']);
    expect(registration.body.user).not.toHaveProperty('passwordHash');

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe('new-user@marketlink.test');
      });

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(404);

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  it('enforces seller and administrator roles on write endpoints', async () => {
    async function tokenFor(email: string, password: string): Promise<string> {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password })
        .expect(200);
      return response.body.accessToken as string;
    }

    const buyerToken = await tokenFor(
      'kupac@marketlink.test',
      'Kupac123!',
    );
    const sellerToken = await tokenFor(
      'prodavac@marketlink.test',
      'Prodavac123!',
    );
    const adminToken = await tokenFor(
      'admin@marketlink.test',
      'Admin123!',
    );

    const listing = {
      title: 'Test listing',
      description: 'Role protected test listing',
      price: 10,
      categoryId: 1,
      location: 'Split',
    };
    const category = { name: 'Test category' };

    await request(app.getHttpServer())
      .post('/listings')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(listing)
      .expect(403);
    const sellerListing = await request(app.getHttpServer())
      .post('/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send(listing)
      .expect(201);
    expect(sellerListing.body.sellerId).toBe(2);
    const adminListing = await request(app.getHttpServer())
      .post('/listings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(listing)
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/listings/${adminListing.body.id}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ title: 'Unauthorized edit' })
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/listings/${sellerListing.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Admin edit' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.title).toBe('Admin edit');
      });
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send(category)
      .expect(403);
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(category)
      .expect(201);
  });

  afterEach(async () => {
    await app.close();
  });
});
