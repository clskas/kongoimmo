import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { loginViaOtp } from '../helpers/auth';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Auth OTP', () => {
  const phone = '+243900000099';

  it('demande OTP puis émet un JWT après vérification', async () => {
    const otpRes = await request(app)
      .post('/auth/otp/request')
      .send({ phone })
      .expect(200);

    expect(otpRes.body.message).toMatch(/OTP/);
    expect(otpRes.body.mock).toMatch(/^\d{6}$/);

    const verifyRes = await request(app)
      .post('/auth/otp/verify')
      .send({ phone, code: otpRes.body.mock })
      .expect(200);

    expect(verifyRes.body.token).toBeDefined();
    expect(verifyRes.body.user.phone).toBe(phone);
    expect(verifyRes.body.user.role).toBe('seeker');
  });

  it('rejette un code OTP invalide', async () => {
    await request(app).post('/auth/otp/request').send({ phone }).expect(200);

    await request(app)
      .post('/auth/otp/verify')
      .send({ phone, code: '000000' })
      .expect(401);
  });

  it('loginViaOtp helper retourne un token utilisable', async () => {
    const { token } = await loginViaOtp(app, '+243900000088');
    const res = await request(app)
      .get('/favorites')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
