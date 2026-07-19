import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Properties', () => {
  it('GET /properties retourne une liste paginée', async () => {
    const res = await request(app).get('/properties').expect(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(20);
    expect(res.body.total).toBeGreaterThanOrEqual(4);
  });

  it('filtre par commune Gombe', async () => {
    const res = await request(app).get('/properties?commune=Gombe').expect(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    res.body.data.forEach((p: { commune: string }) => {
      expect(p.commune.toLowerCase()).toContain('gombe');
    });
  });

  it('filtre par type villa', async () => {
    const res = await request(app).get('/properties?type=villa').expect(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    res.body.data.forEach((p: { propertyType: string }) => {
      expect(p.propertyType).toBe('villa');
    });
  });

  it('filtre par budget maximum', async () => {
    const res = await request(app).get('/properties?budgetMax=700').expect(200);
    res.body.data.forEach((p: { priceUsd: number }) => {
      expect(p.priceUsd).toBeLessThanOrEqual(700);
    });
  });

  it('GET /properties/:id retourne le détail', async () => {
    const res = await request(app)
      .get(`/properties/${SEED.propertyVillaId}`)
      .expect(200);
    expect(res.body.id).toBe(SEED.propertyVillaId);
    expect(res.body.title).toContain('Villa F4');
  });

  it('pagination page 1 limit 2', async () => {
    const res = await request(app).get('/properties?page=1&limit=2').expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.limit).toBe(2);
    expect(res.body.totalPages).toBeGreaterThan(1);
  });

  it('POST /properties crée un bien (auth requis)', async () => {
    const token = tokenForSeedUser('owner');
    const res = await request(app)
      .post('/properties')
      .set(authHeader(token))
      .send({
        title: 'Studio test régression',
        propertyType: 'apartment',
        listingType: 'rent',
        commune: 'Gombe',
        lat: -4.3044,
        lng: -4.3217,
        priceUsd: 400,
        bedrooms: 1,
      })
      .expect(201);

    expect(res.body.title).toBe('Studio test régression');
    expect(res.body.commune).toBe('Gombe');
  });

  it('POST /properties sans auth retourne 401', async () => {
    await request(app)
      .post('/properties')
      .send({ title: 'Sans auth', propertyType: 'villa', commune: 'Gombe', lat: 0, lng: 0, priceUsd: 100 })
      .expect(401);
  });
});
