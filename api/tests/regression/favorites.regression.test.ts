import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Favorites', () => {
  const token = tokenForSeedUser('seeker');

  it('ajoute un favori (auth requis)', async () => {
    await request(app)
      .post('/favorites')
      .set(authHeader(token))
      .send({ propertyId: SEED.propertyHouseId })
      .expect(201);
  });

  it('liste les favoris de l\'utilisateur', async () => {
    const res = await request(app)
      .get('/favorites')
      .set(authHeader(token))
      .expect(200);
    expect(res.body.some((p: { id: string }) => p.id === SEED.propertyHouseId)).toBe(true);
  });

  it('retire un favori', async () => {
    await request(app)
      .delete(`/favorites/${SEED.propertyHouseId}`)
      .set(authHeader(token))
      .expect(200);

    const res = await request(app)
      .get('/favorites')
      .set(authHeader(token))
      .expect(200);
    expect(res.body.some((p: { id: string }) => p.id === SEED.propertyHouseId)).toBe(false);
  });

  it('refuse l\'accès sans token', async () => {
    await request(app).get('/favorites').expect(401);
    await request(app)
      .post('/favorites')
      .send({ propertyId: SEED.propertyVillaId })
      .expect(401);
  });
});
