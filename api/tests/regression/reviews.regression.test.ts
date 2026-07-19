import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Reviews', () => {
  const seekerToken = tokenForSeedUser('seeker');

  it('POST /reviews crée un avis', async () => {
    const res = await request(app)
      .post('/reviews')
      .set(authHeader(seekerToken))
      .send({
        revieweeId: SEED.ownerId,
        propertyId: SEED.propertyVillaId,
        rating: 5,
        comment: 'Excellent propriétaire, très réactif.',
      })
      .expect(201);
    expect(res.body.rating).toBe(5);
    expect(res.body.reviewer_id).toBe(SEED.seekerId);
  });

  it('GET /reviews/user/:userId retourne les avis', async () => {
    const res = await request(app)
      .get(`/reviews/user/${SEED.ownerId}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('POST /reviews sans auth retourne 401', async () => {
    await request(app)
      .post('/reviews')
      .send({ revieweeId: SEED.ownerId, rating: 3, comment: 'Bien' })
      .expect(401);
  });

  it('POST /reviews rating invalide retourne 400', async () => {
    await request(app)
      .post('/reviews')
      .set(authHeader(seekerToken))
      .send({ revieweeId: SEED.ownerId, rating: 6, comment: 'Trop haut' })
      .expect(400);
  });
});
