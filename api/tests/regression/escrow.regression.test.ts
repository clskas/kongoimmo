import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

const STEPS = ['initiated', 'accepted', 'paid', 'keys_confirmed', 'released'] as const;

describe('Régression — Escrow (machine à 5 étapes)', () => {
  let app: Server;
  const payerToken = tokenForSeedUser('seeker');
  const payeeToken = tokenForSeedUser('owner');

  beforeAll(async () => {
    app = await setupTestApp();
  }, 60000);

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

    // step 1→2: payee accepts
    let current = (
      await request(app)
        .post(`/escrow/transactions/${txId}/advance`)
        .set(authHeader(payeeToken))
        .expect(201)
    ).body;
    expect(current.current_step).toBe(2);
    expect(current.status).toBe(STEPS[1]);

    // step 2→3: payer pays
    current = (
      await request(app)
        .post(`/escrow/transactions/${txId}/advance`)
        .set(authHeader(payerToken))
        .expect(201)
    ).body;
    expect(current.current_step).toBe(3);
    expect(current.status).toBe(STEPS[2]);

    // step 3→4: payee confirms keys
    current = (
      await request(app)
        .post(`/escrow/transactions/${txId}/advance`)
        .set(authHeader(payeeToken))
        .expect(201)
    ).body;
    expect(current.current_step).toBe(4);
    expect(current.status).toBe(STEPS[3]);

    // step 4→5: release (payer or payee)
    current = (
      await request(app)
        .post(`/escrow/transactions/${txId}/advance`)
        .set(authHeader(payerToken))
        .expect(201)
    ).body;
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
