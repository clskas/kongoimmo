import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, loginViaOtp } from '../helpers/auth';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

async function loginByEmail(email: string) {
  const req = await request(app).post('/auth/otp/request').send({ email }).expect(200);
  expect(req.body.channel).toBe('email');
  const res = await request(app).post('/auth/otp/verify').send({ email, code: req.body.mock }).expect(200);
  return res.body as { token: string; user: { id: string; phone: string | null; email: string | null; role: string } };
}

describe('Régression — connexion par e-mail', () => {
  it('crée un compte par e-mail (sans téléphone) et normalise la casse', async () => {
    const first = await loginByEmail('Alice.Kinshasa@Example.com');
    expect(first.user.email).toBe('alice.kinshasa@example.com');
    expect(first.user.phone).toBeNull();
    expect(first.user.role).toBe('seeker');

    const again = await loginByEmail('alice.kinshasa@example.com');
    expect(again.user.id).toBe(first.user.id);

    const me = await request(app).get('/users/me').set(authHeader(first.token)).expect(200);
    expect(me.body.email).toBe('alice.kinshasa@example.com');
  });

  it('refuse une adresse invalide', async () => {
    await request(app).post('/auth/otp/request').send({ email: 'pas-une-adresse' }).expect(400);
  });

  it('invalide le code après 5 tentatives erronées', async () => {
    const email = 'brute.force@example.com';
    const req = await request(app).post('/auth/otp/request').send({ email }).expect(200);
    const wrong = req.body.mock === '111111' ? '222222' : '111111';
    for (let i = 0; i < 5; i++) {
      await request(app).post('/auth/otp/verify').send({ email, code: wrong }).expect(401);
    }
    // Même le bon code ne marche plus : il faut en redemander un.
    await request(app).post('/auth/otp/verify').send({ email, code: req.body.mock }).expect(401);
  });

  it("un nouveau code annule le précédent", async () => {
    const email = 'renvoi@example.com';
    const a = await request(app).post('/auth/otp/request').send({ email }).expect(200);
    const b = await request(app).post('/auth/otp/request').send({ email }).expect(200);
    if (a.body.mock !== b.body.mock) {
      await request(app).post('/auth/otp/verify').send({ email, code: a.body.mock }).expect(401);
    }
    await request(app).post('/auth/otp/verify').send({ email, code: b.body.mock }).expect(200);
  });
});

describe('Régression — liaison téléphone ↔ e-mail', () => {
  it('lie un téléphone à un compte e-mail, puis on se connecte au même compte par SMS', async () => {
    const { token, user } = await loginByEmail('lier.tel@example.com');
    const phone = '+243900001201';

    const r = await request(app).post('/auth/link/request').set(authHeader(token)).send({ phone }).expect(200);
    const linked = await request(app)
      .post('/auth/link/verify').set(authHeader(token)).send({ phone, code: r.body.mock }).expect(200);
    expect(linked.body.user).toMatchObject({ id: user.id, phone, email: 'lier.tel@example.com' });
    expect(linked.body.token).toBeDefined();

    const viaSms = await loginViaOtp(app, phone);
    expect(viaSms.user.id).toBe(user.id);
  });

  it('lie un e-mail à un compte téléphone, puis on se connecte au même compte par e-mail', async () => {
    const phone = '+243900001202';
    const { token, user } = await loginViaOtp(app, phone);
    const email = 'lier.mail@example.com';

    const r = await request(app).post('/auth/link/request').set(authHeader(token)).send({ email }).expect(200);
    await request(app).post('/auth/link/verify').set(authHeader(token)).send({ email, code: r.body.mock }).expect(200);

    const viaEmail = await loginByEmail(email);
    expect(viaEmail.user).toMatchObject({ id: user.id, phone, email });
  });

  it("refuse de lier un identifiant appartenant à un autre compte", async () => {
    await loginViaOtp(app, '+243900001203');
    const { token } = await loginByEmail('deja.pris@example.com');
    await request(app)
      .post('/auth/link/request').set(authHeader(token)).send({ phone: '+243900001203' }).expect(409);
  });

  it("un code de connexion ne peut pas servir à lier (et inversement)", async () => {
    const { token } = await loginByEmail('usage.code@example.com');
    const phone = '+243900001204';
    const login = await request(app).post('/auth/otp/request').send({ phone }).expect(200);
    await request(app)
      .post('/auth/link/verify').set(authHeader(token)).send({ phone, code: login.body.mock }).expect(401);
  });

  it("un code de liaison est attaché au compte qui l'a demandé", async () => {
    const a = await loginByEmail('compte.a@example.com');
    const b = await loginByEmail('compte.b@example.com');
    const phone = '+243900001205';
    const r = await request(app).post('/auth/link/request').set(authHeader(a.token)).send({ phone }).expect(200);
    await request(app)
      .post('/auth/link/verify').set(authHeader(b.token)).send({ phone, code: r.body.mock }).expect(401);
  });

  it('exige une connexion pour lier', async () => {
    await request(app).post('/auth/link/request').send({ phone: '+243900001206' }).expect(401);
  });

  it('suppression de compte : e-mail effacé et réutilisable', async () => {
    const email = 'supprime@example.com';
    const first = await loginByEmail(email);
    await request(app).delete('/users/me').set(authHeader(first.token)).expect(200);
    const second = await loginByEmail(email);
    expect(second.user.id).not.toBe(first.user.id);
  });

  it('paiement Mobile Money refusé sans téléphone lié (message explicite)', async () => {
    const { token } = await loginByEmail('sans.tel@example.com');
    const plans = await request(app).get('/subscription-plans');
    const paid = (plans.body as Array<{ id: string; price_usd: string | number }>).find(p => Number(p.price_usd) > 0);
    if (!paid) return;
    const res = await request(app)
      .post('/subscriptions').set(authHeader(token)).send({ planId: paid.id });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/téléphone/);
  });
});
