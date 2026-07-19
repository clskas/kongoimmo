import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Rental Contracts', () => {
  const ownerToken = tokenForSeedUser('owner');
  const seekerToken = tokenForSeedUser('seeker');

  it('GET /rental-contracts liste les contrats', async () => {
    const res = await request(app)
      .get('/rental-contracts')
      .set(authHeader(ownerToken))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('POST /rental-contracts crée un contrat', async () => {
    const res = await request(app)
      .post('/rental-contracts')
      .set(authHeader(ownerToken))
      .send({
        propertyId: SEED.propertyVillaId,
        tenantId: SEED.seekerId,
        monthlyRentUsd: 1200,
        startDate: '2026-07-01',
        endDate: '2027-06-30',
      })
      .expect(201);
    expect(res.body.monthly_rent_usd).toBe("1200.00");
    expect(res.body.owner_id).toBe(SEED.ownerId);
  });

  it('POST /rental-contracts sans auth retourne 401', async () => {
    await request(app)
      .post('/rental-contracts')
      .send({ propertyId: SEED.propertyVillaId, tenantId: SEED.seekerId, monthlyRentUsd: 500, startDate: '2026-07-01' })
      .expect(401);
  });

  it('POST /rental-contracts avec soi-même retourne 400', async () => {
    await request(app)
      .post('/rental-contracts')
      .set(authHeader(ownerToken))
      .send({
        propertyId: SEED.propertyVillaId,
        tenantId: SEED.ownerId,
        monthlyRentUsd: 500,
        startDate: '2026-07-01',
      })
      .expect(400);
  });

  it('PUT /rental-contracts/:id met à jour le statut', async () => {
    const createRes = await request(app)
      .post('/rental-contracts')
      .set(authHeader(ownerToken))
      .send({
        propertyId: SEED.propertyHouseId,
        tenantId: SEED.seekerId,
        monthlyRentUsd: 650,
        startDate: '2026-08-01',
      })
      .expect(201);
    const contractId = createRes.body.id;

    const updateRes = await request(app)
      .put(`/rental-contracts/${contractId}`)
      .set(authHeader(ownerToken))
      .send({ paymentStatus: 'paid' })
      .expect(200);
    expect(updateRes.body.payment_status).toBe('paid');
  });

  it('DELETE /rental-contracts/:id résilie le contrat', async () => {
    const createRes = await request(app)
      .post('/rental-contracts')
      .set(authHeader(ownerToken))
      .send({
        propertyId: SEED.propertyHouseId,
        tenantId: SEED.seekerId,
        monthlyRentUsd: 650,
        startDate: '2026-09-01',
      })
      .expect(201);

    const res = await request(app)
      .delete(`/rental-contracts/${createRes.body.id}`)
      .set(authHeader(ownerToken))
      .expect(200);
    expect(res.body.message).toBe('Contrat terminé');
  });

  it('DELETE sans être owner retourne 403', async () => {
    const createRes = await request(app)
      .post('/rental-contracts')
      .set(authHeader(ownerToken))
      .send({
        propertyId: SEED.propertyHouseId,
        tenantId: SEED.seekerId,
        monthlyRentUsd: 650,
        startDate: '2026-10-01',
      })
      .expect(201);

    await request(app)
      .delete(`/rental-contracts/${createRes.body.id}`)
      .set(authHeader(seekerToken))
      .expect(403);
  });
});
