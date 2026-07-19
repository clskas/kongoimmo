import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import request from 'supertest';
import { tokenForSeedUser, authHeader } from '../helpers/auth';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Property moderation workflow (pending → active)', () => {
  let propertyId: string;

  it('1. owner crée un bien (status = pending)', async () => {
    const token = tokenForSeedUser('owner');
    const res = await request(app)
      .post('/properties')
      .set(authHeader(token))
      .send({
        title: 'Test moderation — pending',
        propertyType: 'house',
        listingType: 'rent',
        commune: 'Gombe',
        lat: -4.31,
        lng: 15.32,
        priceUsd: 500,
      })
      .expect(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.status).toBe('pending');
    propertyId = res.body.id;
  });

  it('2. admin approuve le bien (pending → active)', async () => {
    const token = tokenForSeedUser('admin');
    await request(app)
      .put(`/admin/properties/${propertyId}`)
      .set(authHeader(token))
      .send({ status: 'active' })
      .expect(200);
  });

  it('3. le bien est maintenant active', async () => {
    const res = await request(app).get(`/properties/${propertyId}`).expect(200);
    expect(res.body.status).toBe('active');
  });

  it('4. admin archive le bien (active → archived)', async () => {
    const token = tokenForSeedUser('admin');
    await request(app)
      .put(`/admin/properties/${propertyId}`)
      .set(authHeader(token))
      .send({ status: 'archived' })
      .expect(200);
  });

  it('5. non-admin ne peut pas modifier le statut', async () => {
    const token = tokenForSeedUser('owner');
    await request(app)
      .put(`/admin/properties/${propertyId}`)
      .set(authHeader(token))
      .send({ status: 'active' })
      .expect(403);
  });

  it('6. admin certifie un bien', async () => {
    const token = tokenForSeedUser('admin');
    const res = await request(app)
      .put(`/admin/properties/${propertyId}`)
      .set(authHeader(token))
      .send({ verificationBadge: 'certified' })
      .expect(200);
    expect(res.body.verification_badge).toBe('certified');
  });

  it('7. proprio voit son bien dans le dashboard listings', async () => {
    const token = tokenForSeedUser('owner');
    const res = await request(app).get('/dashboard/owner').set(authHeader(token)).expect(200);
    expect(res.body).toHaveProperty('listings');
    const found = res.body.listings.find((l: any) => l.id === propertyId);
    expect(found).toBeDefined();
    expect(found.status).toBe('archived');
  });
});
