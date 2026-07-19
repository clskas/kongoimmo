import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Nearby (PostGIS)', () => {
  it('GET /properties/nearby retourne les biens à proximité', async () => {
    const res = await request(app)
      .get('/properties/nearby?lat=-4.3044&lng=15.3217&radius=50000')
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    res.body.forEach((p: { commune: string }) => {
      expect(p.commune).toBeDefined();
    });
  });

  it('GET /properties/nearby sans lat/lng retourne 400', async () => {
    await request(app)
      .get('/properties/nearby')
      .expect(400);
  });

  it('GET /properties/nearby avec petit rayon retourne 0 résultats', async () => {
    const res = await request(app)
      .get('/properties/nearby?lat=-5.0000&lng=-5.0000&radius=10')
      .expect(200);
    expect(res.body).toHaveLength(0);
  });
});
