import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, loginViaOtp } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Verifications', () => {
  it('soumet une vérification identité (mock auto-approve)', async () => {
    const { token } = await loginViaOtp(app, '+243900000077');
    const res = await request(app)
      .post('/verifications/identity')
      .set(authHeader(token))
      .send({ documentUrl: 'mock://cni-test.jpg' })
      .expect(201);

    expect(res.body.message).toMatch(/identité/i);

    const me = await request(app)
      .get('/verifications/me')
      .set(authHeader(token))
      .expect(200);
    expect(me.body.trustLevel).toBeGreaterThanOrEqual(1);
    expect(me.body.verifications.some((v: { type: string }) => v.type === 'identity')).toBe(true);
  });

  it('soumet une vérification bien (mock auto-approve)', async () => {
    const token = (await loginViaOtp(app, '+243900000066')).token;
    const res = await request(app)
      .post('/verifications/property')
      .set(authHeader(token))
      .send({ propertyId: SEED.propertyHouseId, documentUrl: 'mock://title-deed.pdf' })
      .expect(201);

    expect(res.body.message).toMatch(/bien/i);

    const prop = await request(app).get(`/properties/${SEED.propertyHouseId}`).expect(200);
    expect(prop.body.verificationBadge).toBe('certified');
  });
});
