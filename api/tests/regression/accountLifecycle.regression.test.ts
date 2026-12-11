import type { Server } from 'http';
import request from 'supertest';
import { setupTestApp } from '../helpers/app';
import { tokenForSeedUser, authHeader, loginViaOtp } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Admin — garde-fous', () => {
  const admin = () => authHeader(tokenForSeedUser('admin'));

  it('refuse un rôle invalide', async () => {
    await request(app).put(`/admin/users/${SEED.seekerId}`).set(admin()).send({ role: 'superuser' }).expect(400);
  });

  it("empêche l'admin de se retirer son propre rôle", async () => {
    await request(app).put(`/admin/users/${SEED.adminId}`).set(admin()).send({ role: 'seeker' }).expect(400);
  });

  it('refuse un identifiant non UUID', async () => {
    await request(app).delete('/admin/users/not-a-uuid').set(admin()).expect(400);
  });

  it('suspend puis réactive un compte et trace les actions', async () => {
    await request(app).post(`/admin/users/${SEED.agencyId}/suspend`).set(admin()).send({ reason: 'test' }).expect(200);
    // Le token existant (365 j) est immédiatement refusé
    await request(app).get('/users/me').set(authHeader(tokenForSeedUser('agency'))).expect(403);

    await request(app).post(`/admin/users/${SEED.agencyId}/unsuspend`).set(admin()).expect(200);
    await request(app).get('/users/me').set(authHeader(tokenForSeedUser('agency'))).expect(200);

    const log = await request(app).get('/admin/audit-log').set(admin()).expect(200);
    const actions = log.body.map((r: { action: string }) => r.action);
    expect(actions).toEqual(expect.arrayContaining(['user.suspend', 'user.unsuspend']));
  });

  it('liste transactions escrow et avis', async () => {
    const escrow = await request(app).get('/admin/escrow').set(admin()).expect(200);
    expect(Array.isArray(escrow.body)).toBe(true);
    const reviews = await request(app).get('/admin/reviews').set(admin()).expect(200);
    expect(Array.isArray(reviews.body)).toBe(true);
  });
});

describe('DELETE /users/me', () => {
  it('anonymise le compte et invalide le token', async () => {
    const phone = '+243900000777';
    const { token, user } = await loginViaOtp(app, phone);

    await request(app).delete('/users/me').set(authHeader(token)).expect(200);
    await request(app).get('/users/me').set(authHeader(token)).expect(401);

    // Le même numéro peut recréer un compte neuf
    const again = await loginViaOtp(app, phone);
    expect(again.user.id).not.toBe(user.id);
  });
});

describe('Compte de review stores (REVIEW_PHONE / REVIEW_OTP)', () => {
  afterEach(() => {
    delete process.env.REVIEW_PHONE;
    delete process.env.REVIEW_OTP;
  });

  it('accepte le code fixe sans le renvoyer dans la réponse', async () => {
    process.env.REVIEW_PHONE = '+243000000999';
    process.env.REVIEW_OTP = '482915';
    const res = await request(app).post('/auth/otp/request').send({ phone: '+243000000999' }).expect(200);
    expect(res.body.mock).toBeUndefined();
    const verify = await request(app)
      .post('/auth/otp/verify').send({ phone: '+243000000999', code: '482915' }).expect(200);
    expect(verify.body.token).toBeTruthy();
  });
});

describe('Escrow — règles de libération', () => {
  it("le bénéficiaire ne peut pas se libérer les fonds ; une transaction annulée est figée", async () => {
    const payer = authHeader(tokenForSeedUser('seeker'));
    const payee = authHeader(tokenForSeedUser('owner'));
    const tx = (await request(app).post('/escrow/transactions').set(payer)
      .send({ propertyId: SEED.propertyVillaId, payeeId: SEED.ownerId, amountUsd: 100 })).body;
    expect(tx.id).toBeTruthy();
    const adv = (h: Record<string, string>) => request(app).post(`/escrow/transactions/${tx.id}/advance`).set(h);
    await adv(payee).expect(201);   // 1 → 2 accepté
    await adv(payer).expect(201);   // 2 → 3 payé (mock)
    await adv(payee).expect(201);   // 3 → 4 clés remises
    await adv(payee).expect(400);   // 4 → 5 refusé au bénéficiaire

    await request(app).post(`/admin/escrow/${tx.id}/cancel`)
      .set(authHeader(tokenForSeedUser('admin'))).send({ reason: 'litige' }).expect(200);
    await adv(payer).expect(400);   // annulée : plus de libération possible
  });
});
