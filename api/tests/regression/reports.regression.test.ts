import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Reports', () => {
  const seekerToken = tokenForSeedUser('seeker');

  it('POST /reports crée un signalement', async () => {
    const res = await request(app)
      .post('/reports')
      .set(authHeader(seekerToken))
      .send({
        propertyId: SEED.propertyVillaId,
        reason: 'fake_listing',
        description: 'Cette annonce semble frauduleuse.',
      })
      .expect(201);
    expect(res.body.report.status).toBe('open');
    expect(res.body.report.reason).toBe('fake_listing');
  });

  it('POST /reports sans auth retourne 401', async () => {
    await request(app)
      .post('/reports')
      .send({ reason: 'other', description: 'Test' })
      .expect(401);
  });

  it('POST /reports reason invalide retourne 400', async () => {
    await request(app)
      .post('/reports')
      .set(authHeader(seekerToken))
      .send({ reason: 'invalid_reason', description: 'test' })
      .expect(400);
  });
});
