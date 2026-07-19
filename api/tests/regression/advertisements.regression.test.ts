import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import request from 'supertest';
import { tokenForSeedUser, authHeader } from '../helpers/auth';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('GET /advertisements', () => {
  it('retourne les publicités actives', async () => {
    const res = await request(app).get('/advertisements').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('filtre par position', async () => {
    const res = await request(app).get('/advertisements?position=home_banner').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('GET /advertisements/all', () => {
  it('bloque les non-admin', async () => {
    const token = tokenForSeedUser('seeker');
    await request(app)
      .get('/advertisements/all')
      .set(authHeader(token))
      .expect(403);
  });

  it('permet aux admin', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app)
      .get('/advertisements/all')
      .set(authHeader(token))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('POST /advertisements', () => {
  it('crée une publicité (admin)', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app)
      .post('/advertisements')
      .set(authHeader(token))
      .send({ title: 'Test Ad', imageUrl: 'http://example.com/img.jpg', position: 'home_banner' })
      .expect(201);
    expect(res.body.title).toBe('Test Ad');
  });

  it('bloque les non-admin', async () => {
    const token = tokenForSeedUser('owner');
    await request(app)
      .post('/advertisements')
      .set(authHeader(token))
      .send({ title: 'Test', imageUrl: 'http://example.com/img.jpg' })
      .expect(403);
  });

  it('valide les champs requis', async () => {
    const token = tokenForSeedUser('admin');
    await request(app)
      .post('/advertisements')
      .set(authHeader(token))
      .send({ title: 'Test' })
      .expect(400);
  });
});

describe('PUT /advertisements/:id', () => {
  it('met à jour une publicité (admin)', async () => {
    const token = tokenForSeedUser('admin');
    const created = await request(app)
      .post('/advertisements')
      .set(authHeader(token))
      .send({ title: 'Update Test', imageUrl: 'http://example.com/img.jpg' })
      .expect(201);
    const res = await request(app)
      .put(`/advertisements/${created.body.id}`)
      .set(authHeader(token))
      .send({ title: 'Updated' })
      .expect(200);
    expect(res.body.title).toBe('Updated');
  });
});

describe('DELETE /advertisements/:id', () => {
  it('supprime une publicité (admin)', async () => {
    const token = tokenForSeedUser('admin');
    const created = await request(app)
      .post('/advertisements')
      .set(authHeader(token))
      .send({ title: 'Delete Test', imageUrl: 'http://example.com/img.jpg' })
      .expect(201);
    await request(app)
      .delete(`/advertisements/${created.body.id}`)
      .set(authHeader(token))
      .expect(200);
  });
});
