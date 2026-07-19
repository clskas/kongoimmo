import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import request from 'supertest';
import { tokenForSeedUser, authHeader } from '../helpers/auth';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('GET /admin/users', () => {
  it('liste les utilisateurs (admin)', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app).get('/admin/users').set(authHeader(token)).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(6);
  });

  it('bloque les non-admin', async () => {
    const token = tokenForSeedUser('seeker');
    await request(app).get('/admin/users').set(authHeader(token)).expect(403);
  });
});

describe('GET /admin/verifications', () => {
  it('liste les vérifications (admin)', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app).get('/admin/verifications').set(authHeader(token)).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('GET /admin/properties', () => {
  it('liste les biens (admin)', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app).get('/admin/properties').set(authHeader(token)).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('inclut le nom du propriétaire', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app).get('/admin/properties').set(authHeader(token)).expect(200);
    expect(res.body[0]).toHaveProperty('owner_name');
  });
});

describe('PUT /admin/users/:id', () => {
  it('modifie le rôle (admin)', async () => {
    const token = tokenForSeedUser('admin');
    await request(app)
      .put('/admin/users/a0000000-0000-4000-8000-000000000003')
      .set(authHeader(token))
      .send({ role: 'owner' })
      .expect(200);
  });

  it('recherche un utilisateur inexistant', async () => {
    const token = tokenForSeedUser('admin');
    await request(app)
      .put('/admin/users/00000000-0000-0000-0000-000000000000')
      .set(authHeader(token))
      .send({ role: 'owner' })
      .expect(404);
  });
});

describe('GET /users/me', () => {
  it('retourne le profil de l\'utilisateur connecté', async () => {
    const token = tokenForSeedUser('owner');
    const res = await request(app).get('/users/me').set(authHeader(token)).expect(200);
    expect(res.body).toHaveProperty('phone');
    expect(res.body.phone).toBe('+243900000001');
  });

  it('nécessite une authentification', async () => {
    await request(app).get('/users/me').expect(401);
  });
});

describe('PUT /users/me', () => {
  it('met à jour le nom complet', async () => {
    const token = tokenForSeedUser('owner');
    await request(app)
      .put('/users/me')
      .set(authHeader(token))
      .send({ fullName: 'Jean Mis à Jour' })
      .expect(200);
  });
});
