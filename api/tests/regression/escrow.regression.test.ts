import request from 'supertest';
import { createApp } from '../../src/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

const app = createApp();

const STEPS = ['initiated', 'accepted', 'paid', 'keys_confirmed', 'released'] as const;

describe('Régression — Escrow (machine à 5 étapes)', () => {
  const payerToken = tokenForSeedUser('seeker');

  it('parcours complet initiate → release', async () => {
    const createRes = await request(app)
      .post('/escrow/transactions')
      .set(authHeader(payerToken))
      .send({
        propertyId: SEED.propertyApartmentId,
        payeeId: SEED.ownerId,
        amountUsd: 650,
      })
      .expect(201);

    const txId = createRes.body.id;
    expect(createRes.body.status).toBe('initiated');
    expect(createRes.body.current_step).toBe(1);

    let current = createRes.body;
    for (let step = 2; step <= 5; step++) {
      const advanceRes = await request(app)
        .post(`/escrow/transactions/${txId}/advance`)
        .set(authHeader(payerToken))
        .expect(200);
      current = advanceRes.body;
      expect(current.current_step).toBe(step);
      expect(current.status).toBe(STEPS[step - 1]);
    }

    expect(current.status).toBe('released');
    expect(current.current_step).toBe(5);
  });

  it('liste les transactions de l\'utilisateur', async () => {
    const res = await request(app)
      .get('/escrow/transactions')
      .set(authHeader(payerToken))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });
});
